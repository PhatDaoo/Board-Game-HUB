import { BOARD_TILES, COLOR_GROUP_TILES, getTile } from './boardData';
import {
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  getCurrentPlayer,
  getEffectiveBuildCost,
  getPlayer,
  getUnmortgageCost,
  hasFullColorSet,
} from './engine';
import { ColorGroup, GameAction, GameState } from './types';

const COLOR_PRIORITY: ColorGroup[] = [
  'ORANGE',
  'RED',
  'YELLOW',
  'LIGHT_BLUE',
  'PINK',
  'GREEN',
  'DARK_BLUE',
  'BROWN',
];

function evaluateTileStrategicValue(state: GameState, playerId: string, tileId: number): number {
  const tile = getTile(tileId);
  const basePrice = tile.price ?? 100;
  if (!tile.colorGroup) {
    // Railroads & Utilities
    return basePrice * 1.05;
  }

  const groupIds = COLOR_GROUP_TILES[tile.colorGroup];
  const ownedByMe = groupIds.filter((id) => state.properties[id]?.ownerId === playerId).length;
  const ownedByOthers = groupIds.filter(
    (id) => state.properties[id]?.ownerId && state.properties[id]?.ownerId !== playerId,
  ).length;

  // Completes my monopoly!
  if (ownedByMe === groupIds.length - 1) {
    return basePrice * 1.45;
  }
  // Blocks an opponent's monopoly!
  if (ownedByOthers === groupIds.length - 1) {
    return basePrice * 1.3;
  }
  if (ownedByMe > 0) {
    return basePrice * 1.15;
  }
  return basePrice * 0.95;
}

function getBoardDangerScore(state: GameState, botId: string): number {
  let housesOwnedByOthers = 0;
  for (const prop of Object.values(state.properties)) {
    if (prop.ownerId && prop.ownerId !== botId) {
      housesOwnedByOthers += prop.houses;
    }
  }
  return housesOwnedByOthers;
}

/**
 * Returns the next action a Bot AI should take if it currently has a pending decision,
 * or null if no Bot needs to act right now.
 * If `includeDisconnected` is true, also acts for disconnected human players (server anti-stall).
 */
export function getNextBotAction(
  state: GameState,
  includeDisconnected = false,
): GameAction | null {
  if (state.phase === 'GAME_OVER') return null;

  const isAutoControlled = (p?: { isBot: boolean; connected: boolean; bankrupt: boolean }) =>
    !!p && !p.bankrupt && (p.isBot || (includeDisconnected && !p.connected));

  // 1. Pending Trade directed at a Bot (or disconnected player)
  if (state.pendingTrade) {
    const recipient = getPlayer(state, state.pendingTrade.toPlayerId);
    if (isAutoControlled(recipient)) {
      return decideTradeResponse(state, recipient!.id);
    }
    return null;
  }

  // 2. Auction turn for a Bot (or disconnected player)
  if (state.phase === 'AUCTION' && state.auction) {
    const bidderId = state.auction.activeBidderIds[state.auction.currentBidderIndex];
    const bidder = getPlayer(state, bidderId);
    if (isAutoControlled(bidder)) {
      return decideAuctionAction(state, bidder!.id);
    }
    return null;
  }

  // 2b. Blind Auction submission for any Bot (or disconnected player) who hasn't bid yet
  if (state.phase === 'BLIND_AUCTION' && state.blindAuction) {
    for (const bidderId of state.blindAuction.eligibleBidderIds) {
      if (state.blindAuction.bids[bidderId] === null) {
        const bidder = getPlayer(state, bidderId);
        if (isAutoControlled(bidder)) {
          const maxVal = Math.floor(
            evaluateTileStrategicValue(state, bidder!.id, state.blindAuction.tileId),
          );
          const safeMax = Math.min(bidder!.cash - 80, maxVal);
          const amount = safeMax >= 10 ? Math.max(10, Math.floor((safeMax * 0.78) / 10) * 10) : 0;
          return {
            type: 'SUBMIT_BLIND_BID',
            playerId: bidder!.id,
            amount: amount <= bidder!.cash ? amount : 0,
          };
        }
      }
    }
    return null;
  }

  // 3. Debt resolution for a Bot (or disconnected player)
  if (state.phase === 'DEBT_RESOLUTION' && state.debt) {
    const debtor = getPlayer(state, state.debt.debtorId);
    if (isAutoControlled(debtor)) {
      return decideDebtAction(state, debtor!.id);
    }
    return null;
  }

  // 4. Card reveal for a Bot (or disconnected player)
  if (state.phase === 'CARD_REVEAL' && state.pendingCard) {
    const cardPlayer = getPlayer(state, state.pendingCard.playerId);
    if (isAutoControlled(cardPlayer)) {
      return { type: 'ACKNOWLEDGE_CARD', playerId: cardPlayer!.id };
    }
    return null;
  }

  // 5. Normal turn phases for current player if Bot (or disconnected)
  const current = getCurrentPlayer(state);
  if (!isAutoControlled(current)) return null;

  if (state.phase === 'WAITING_ROLL') {
    if (current.inJail) {
      const danger = getBoardDangerScore(state, current.id);
      if (danger < 6) {
        if (current.getOutOfJailCards.length > 0) {
          return { type: 'USE_JAIL_CARD', playerId: current.id };
        }
        if (current.cash >= 250) {
          return { type: 'PAY_JAIL_FINE', playerId: current.id };
        }
      }
    }
    return { type: 'ROLL_DICE', playerId: current.id };
  }

  if (state.phase === 'LANDED_DECISION') {
    const tile = getTile(current.position);
    const price = tile.price ?? 0;
    const strategicValue = evaluateTileStrategicValue(state, current.id, tile.id);
    const minBuffer = strategicValue >= price * 1.25 ? 40 : 140;
    if (current.cash >= price + minBuffer) {
      return { type: 'BUY_PROPERTY', playerId: current.id };
    }
    return { type: 'START_AUCTION', playerId: current.id };
  }

  if (state.phase === 'TURN_END') {
    // 0. Smart Power Card usage if enabled
    if (state.rules.enablePowerCards && current.powerCards.length > 0) {
      const wealthCard = current.powerCards.find((c) => c.kind === 'WEALTH_TAX');
      if (wealthCard) {
        return { type: 'USE_POWER_CARD', playerId: current.id, cardId: wealthCard.id };
      }

      const freezeCard = current.powerCards.find((c) => c.kind === 'FREEZE_TILE');
      if (freezeCard) {
        // Freeze opponent's highest-house/highest-price unmortgaged property
        const targetProp = Object.values(state.properties)
          .filter(
            (p) =>
              p.ownerId &&
              p.ownerId !== current.id &&
              !p.mortgaged &&
              p.frozenRounds === 0,
          )
          .sort(
            (a, b) =>
              b.houses * 500 + (BOARD_TILES[b.tileId].price ?? 0) -
              (a.houses * 500 + (BOARD_TILES[a.tileId].price ?? 0)),
          )[0];
        if (targetProp && (targetProp.houses > 0 || (BOARD_TILES[targetProp.tileId].price ?? 0) >= 240)) {
          return {
            type: 'USE_POWER_CARD',
            playerId: current.id,
            cardId: freezeCard.id,
            targetTileId: targetProp.tileId,
          };
        }
      }
    }

    // First: unmortgage if plenty of cash
    for (const prop of Object.values(state.properties)) {
      if (prop.ownerId === current.id && prop.mortgaged) {
        const cost = getUnmortgageCost(prop.tileId);
        if (current.cash >= cost + 250 && canUnmortgage(state, current.id, prop.tileId).ok) {
          return { type: 'UNMORTGAGE_PROPERTY', playerId: current.id, tileId: prop.tileId };
        }
      }
    }

    // Second: build houses on owned full color sets while preserving safety cash
    for (const group of COLOR_PRIORITY) {
      if (!hasFullColorSet(state, current.id, group)) continue;
      const groupIds = COLOR_GROUP_TILES[group];
      for (const tileId of groupIds) {
        const effectiveCost = getEffectiveBuildCost(state, current.id, tileId);
        const safetyReserve = 220;
        if (
          effectiveCost > 0 &&
          current.cash >= effectiveCost + safetyReserve &&
          canBuildHouse(state, current.id, tileId).ok
        ) {
          // Activate HALF_BUILD voucher right before building if we hold one
          const halfCard = current.powerCards.find((c) => c.kind === 'HALF_BUILD');
          if (halfCard && !current.halfBuildActive) {
            return { type: 'USE_POWER_CARD', playerId: current.id, cardId: halfCard.id };
          }
          return { type: 'BUILD_HOUSE', playerId: current.id, tileId };
        }
      }
    }

    return { type: 'END_TURN', playerId: current.id };
  }

  return null;
}

function decideAuctionAction(state: GameState, botId: string): GameAction {
  const auction = state.auction!;
  const bot = getPlayer(state, botId)!;
  const maxWilling = Math.min(
    bot.cash - 60,
    Math.floor(evaluateTileStrategicValue(state, botId, auction.tileId)),
  );
  const nextBid = auction.currentBid === 0 ? 10 : auction.currentBid + 10;

  if (auction.highestBidderId === botId) {
    return { type: 'PASS_AUCTION', playerId: botId };
  }

  if (nextBid <= maxWilling && nextBid <= bot.cash) {
    // Slightly faster bid increments if way below valuation
    const jump = maxWilling - nextBid > 80 ? 20 : 10;
    const bidAmount = Math.min(
      maxWilling,
      auction.currentBid === 0 ? Math.min(20, maxWilling) : auction.currentBid + jump,
    );
    if (bidAmount >= nextBid && bidAmount <= bot.cash) {
      return { type: 'PLACE_BID', playerId: botId, amount: bidAmount };
    }
    return { type: 'PLACE_BID', playerId: botId, amount: nextBid };
  }

  return { type: 'PASS_AUCTION', playerId: botId };
}

function decideDebtAction(state: GameState, botId: string): GameAction {
  const debt = state.debt!;
  const bot = getPlayer(state, botId)!;

  if (bot.cash >= debt.amount) {
    return { type: 'RESOLVE_DEBT', playerId: botId };
  }

  // 1. Mortgage non-monopoly properties first
  const myProps = Object.values(state.properties).filter((p) => p.ownerId === botId);
  const nonMonopoly = myProps.filter((p) => {
    const tile = BOARD_TILES[p.tileId];
    return !tile.colorGroup || !hasFullColorSet(state, botId, tile.colorGroup);
  });

  for (const prop of nonMonopoly) {
    if (canMortgage(state, botId, prop.tileId).ok) {
      return { type: 'MORTGAGE_PROPERTY', playerId: botId, tileId: prop.tileId };
    }
  }

  // 2. Sell houses (highest house count first to respect even-selling rule)
  const withHouses = myProps
    .filter((p) => p.houses > 0)
    .sort((a, b) => b.houses - a.houses);
  for (const prop of withHouses) {
    if (canSellHouse(state, botId, prop.tileId).ok) {
      return { type: 'SELL_HOUSE', playerId: botId, tileId: prop.tileId };
    }
  }

  // 3. Mortgage remaining properties
  for (const prop of myProps) {
    if (canMortgage(state, botId, prop.tileId).ok) {
      return { type: 'MORTGAGE_PROPERTY', playerId: botId, tileId: prop.tileId };
    }
  }

  // 4. Cannot raise enough funds -> declare bankruptcy
  return { type: 'DECLARE_BANKRUPTCY', playerId: botId };
}

function decideTradeResponse(state: GameState, botId: string): GameAction {
  const trade = state.pendingTrade!;

  // Calculate value received vs value given
  let receivedValue = trade.offerCash + trade.offerJailCards * 50;
  for (const id of trade.offerTileIds) {
    const prop = state.properties[id];
    const base = evaluateTileStrategicValue(state, botId, id);
    receivedValue += prop.mortgaged ? base * 0.55 : base;
  }

  let givenValue = trade.requestCash + trade.requestJailCards * 50;
  for (const id of trade.requestTileIds) {
    const prop = state.properties[id];
    const base = evaluateTileStrategicValue(state, botId, id);
    givenValue += prop.mortgaged ? base * 0.55 : base;
  }

  // Penalize giving a tile that completes opponent's monopoly
  for (const id of trade.requestTileIds) {
    const tile = BOARD_TILES[id];
    if (tile.colorGroup) {
      const groupIds = COLOR_GROUP_TILES[tile.colorGroup];
      const oppOwned = groupIds.filter(
        (gid) =>
          state.properties[gid].ownerId === trade.fromPlayerId ||
          trade.requestTileIds.includes(gid),
      ).length;
      if (oppOwned === groupIds.length) {
        givenValue += (tile.price ?? 100) * 0.6;
      }
    }
  }

  const accept = receivedValue >= givenValue * 0.98;
  return { type: 'RESPOND_TRADE', playerId: botId, accept };
}
