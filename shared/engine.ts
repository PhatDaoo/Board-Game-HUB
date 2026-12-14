import {
  BOARD_TILES,
  COLOR_GROUP_TILES,
  getTile,
  isOwnableTile,
  RAILROAD_TILE_IDS,
  UTILITY_TILE_IDS,
} from './boardData';
import { ALL_CARDS_BY_ID, CHANCE_CARDS, COMMUNITY_CHEST_CARDS } from './cardsData';
import { ALL_MARKET_EVENTS, ALL_POWER_CARD_KINDS } from './powerCards';
import {
  ActionResult,
  ColorGroup,
  GameAction,
  GameRules,
  GameState,
  LogKey,
  Player,
  PowerCardInstance,
  PropertyState,
  TokenId,
} from './types';

export const DEFAULT_RULES: GameRules = {
  startingCash: 1500,
  mapTheme: 'classic',
  freeParkingJackpot: false,
  enablePowerCards: false,
  enableMarketEvents: false,
  enableBlindAuction: false,
};

function drawRandomPowerCard(rng: () => number, salt: number): PowerCardInstance {
  const kind = ALL_POWER_CARD_KINDS[Math.floor(rng() * ALL_POWER_CARD_KINDS.length)];
  return {
    id: `pw_${Date.now().toString(36)}_${salt}_${Math.floor(rng() * 10000)}`,
    kind,
  };
}

export interface PlayerInitInput {
  id: string;
  name: string;
  token: TokenId;
  color: string;
  isBot: boolean;
  connected?: boolean;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function addLog(
  state: GameState,
  key: LogKey,
  params?: Record<string, string | number>,
): void {
  state.logs.unshift({
    id: `${Date.now()}_${state.logs.length}_${Math.floor(Math.random() * 10000)}`,
    timestamp: Date.now(),
    key,
    params,
  });
  if (state.logs.length > 120) {
    state.logs.length = 120;
  }
}

export function createInitialGameState(
  playersInput: PlayerInitInput[],
  rules: Partial<GameRules> = {},
  rng: () => number = Math.random,
): GameState {
  const mergedRules: GameRules = { ...DEFAULT_RULES, ...rules };
  const players: Player[] = playersInput.map((p, idx) => ({
    id: p.id,
    name: p.name,
    token: p.token,
    color: p.color,
    isBot: p.isBot,
    connected: p.connected ?? true,
    cash: mergedRules.startingCash,
    position: 0,
    inJail: false,
    jailTurns: 0,
    getOutOfJailCards: [],
    powerCards: mergedRules.enablePowerCards ? [drawRandomPowerCard(rng, idx)] : [],
    halfBuildActive: false,
    bankrupt: false,
  }));

  const properties: Record<number, PropertyState> = {};
  for (const tile of BOARD_TILES) {
    if (isOwnableTile(tile)) {
      properties[tile.id] = {
        tileId: tile.id,
        ownerId: null,
        houses: 0,
        mortgaged: false,
        frozenRounds: 0,
      };
    }
  }

  const state: GameState = {
    id: `game_${Date.now()}`,
    rules: mergedRules,
    players,
    properties,
    currentPlayerIndex: 0,
    phase: 'WAITING_ROLL',
    turnNumber: 1,
    roundNumber: 1,
    dice: null,
    doublesCount: 0,
    canRollAgain: false,
    bankHouses: 32,
    bankHotels: 12,
    freeParkingPot: 0,
    activeMarketEvent: null,
    chanceDeck: shuffle(
      CHANCE_CARDS.map((c) => c.id),
      rng,
    ),
    communityChestDeck: shuffle(
      COMMUNITY_CHEST_CARDS.map((c) => c.id),
      rng,
    ),
    pendingCard: null,
    pendingRentOverride: null,
    auction: null,
    blindAuction: null,
    debt: null,
    pendingTrade: null,
    winnerId: null,
    lastMove: null,
    logs: [],
  };

  addLog(state, 'GAME_STARTED', { count: players.length });
  return state;
}

export function getPlayer(state: GameState, playerId: string): Player | undefined {
  return state.players.find((p) => p.id === playerId);
}

export function getCurrentPlayer(state: GameState): Player {
  return state.players[state.currentPlayerIndex];
}

export function getUnmortgageCost(tileId: number): number {
  const tile = getTile(tileId);
  const base = tile.mortgageValue ?? 0;
  return base + Math.ceil(base / 10);
}

export function hasFullColorSet(
  state: GameState,
  playerId: string,
  colorGroup: ColorGroup,
): boolean {
  const tileIds = COLOR_GROUP_TILES[colorGroup];
  return tileIds.every((id) => state.properties[id]?.ownerId === playerId);
}

export function getOwnedRailroadCount(state: GameState, playerId: string): number {
  return RAILROAD_TILE_IDS.filter(
    (id) => state.properties[id]?.ownerId === playerId && !state.properties[id]?.mortgaged,
  ).length;
}

export function getOwnedUtilityCount(state: GameState, playerId: string): number {
  return UTILITY_TILE_IDS.filter(
    (id) => state.properties[id]?.ownerId === playerId && !state.properties[id]?.mortgaged,
  ).length;
}

export function calculateRent(
  state: GameState,
  tileId: number,
  diceTotal: number,
  override?: { multiplier: number; type: 'RAILROAD' | 'UTILITY' } | null,
): number {
  const tile = getTile(tileId);
  const prop = state.properties[tileId];
  if (!prop || !prop.ownerId || prop.mortgaged || prop.frozenRounds > 0) return 0;

  let rent = 0;

  if (tile.type === 'PROPERTY' && tile.rents && tile.colorGroup) {
    if (prop.houses > 0) {
      rent = tile.rents[prop.houses];
    } else {
      const base = tile.rents[0];
      rent = hasFullColorSet(state, prop.ownerId, tile.colorGroup) ? base * 2 : base;
    }
  } else if (tile.type === 'RAILROAD') {
    const count = RAILROAD_TILE_IDS.filter(
      (id) => state.properties[id]?.ownerId === prop.ownerId,
    ).length;
    const baseRent = 25 * Math.pow(2, Math.max(0, count - 1));
    rent = override?.type === 'RAILROAD' ? baseRent * override.multiplier : baseRent;
  } else if (tile.type === 'UTILITY') {
    if (override?.type === 'UTILITY') {
      rent = diceTotal * override.multiplier;
    } else {
      const count = UTILITY_TILE_IDS.filter(
        (id) => state.properties[id]?.ownerId === prop.ownerId,
      ).length;
      const mult = count >= 2 ? 10 : 4;
      rent = diceTotal * mult;
    }
  }

  if (state.activeMarketEvent?.kind === 'TOURISM_BOOM') {
    rent = Math.round(rent * 1.5);
  } else if (state.activeMarketEvent?.kind === 'RECESSION') {
    rent = Math.round(rent * 0.5);
  }

  return rent;
}

export function getEffectiveBuildCost(
  state: GameState,
  playerId: string,
  tileId: number,
): number {
  const tile = getTile(tileId);
  const player = getPlayer(state, playerId);
  let cost = tile.houseCost ?? 0;
  if (state.activeMarketEvent?.kind === 'CONSTRUCTION_BOOM') {
    cost = Math.floor(cost * 0.7);
  }
  if (player?.halfBuildActive) {
    cost = Math.floor(cost * 0.5);
  }
  return cost;
}

export function getPlayerNetWorth(state: GameState, playerId: string): number {
  const player = getPlayer(state, playerId);
  if (!player || player.bankrupt) return 0;
  let total = player.cash;
  for (const prop of Object.values(state.properties)) {
    if (prop.ownerId === playerId) {
      const tile = getTile(prop.tileId);
      total += prop.mortgaged ? (tile.mortgageValue ?? 0) : (tile.price ?? 0);
      if (prop.houses > 0 && tile.houseCost) {
        total += prop.houses * tile.houseCost;
      }
    }
  }
  return total;
}

export function canBuildHouse(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  const player = getPlayer(state, playerId);
  const tile = BOARD_TILES[tileId];
  const prop = state.properties[tileId];
  if (!player || player.bankrupt) return { ok: false, reason: 'INVALID_PLAYER' };
  if (!tile || tile.type !== 'PROPERTY' || !tile.colorGroup || !tile.houseCost || !prop) {
    return { ok: false, reason: 'NOT_BUILDABLE' };
  }
  if (prop.ownerId !== playerId) return { ok: false, reason: 'NOT_OWNER' };
  if (!hasFullColorSet(state, playerId, tile.colorGroup)) {
    return { ok: false, reason: 'NEED_FULL_SET' };
  }
  const groupIds = COLOR_GROUP_TILES[tile.colorGroup];
  if (groupIds.some((id) => state.properties[id].mortgaged)) {
    return { ok: false, reason: 'GROUP_MORTGAGED' };
  }
  if (prop.houses >= 5) return { ok: false, reason: 'MAX_LEVEL' };
  const minHouses = Math.min(...groupIds.map((id) => state.properties[id].houses));
  if (prop.houses > minHouses) return { ok: false, reason: 'EVEN_BUILD_RULE' };
  if (prop.houses === 4) {
    if (state.bankHotels <= 0) return { ok: false, reason: 'NO_BANK_HOTELS' };
  } else {
    if (state.bankHouses <= 0) return { ok: false, reason: 'NO_BANK_HOUSES' };
  }
  const buildCost = getEffectiveBuildCost(state, playerId, tileId);
  if (player.cash < buildCost) return { ok: false, reason: 'INSUFFICIENT_CASH' };
  return { ok: true };
}

export function canSellHouse(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  const player = getPlayer(state, playerId);
  const tile = BOARD_TILES[tileId];
  const prop = state.properties[tileId];
  if (!player || player.bankrupt) return { ok: false, reason: 'INVALID_PLAYER' };
  if (!tile || tile.type !== 'PROPERTY' || !tile.colorGroup || !prop) {
    return { ok: false, reason: 'NOT_BUILDABLE' };
  }
  if (prop.ownerId !== playerId) return { ok: false, reason: 'NOT_OWNER' };
  if (prop.houses <= 0) return { ok: false, reason: 'NO_HOUSES' };
  const groupIds = COLOR_GROUP_TILES[tile.colorGroup];
  const maxHouses = Math.max(...groupIds.map((id) => state.properties[id].houses));
  if (prop.houses < maxHouses) return { ok: false, reason: 'EVEN_SELL_RULE' };
  return { ok: true };
}

export function canMortgage(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  const prop = state.properties[tileId];
  if (!tile || !prop || prop.ownerId !== playerId) return { ok: false, reason: 'NOT_OWNER' };
  if (prop.mortgaged) return { ok: false, reason: 'ALREADY_MORTGAGED' };
  if (tile.colorGroup) {
    const groupIds = COLOR_GROUP_TILES[tile.colorGroup];
    if (groupIds.some((id) => state.properties[id].houses > 0)) {
      return { ok: false, reason: 'SELL_HOUSES_FIRST' };
    }
  }
  return { ok: true };
}

export function canUnmortgage(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  const player = getPlayer(state, playerId);
  const prop = state.properties[tileId];
  if (!player || !prop || prop.ownerId !== playerId) return { ok: false, reason: 'NOT_OWNER' };
  if (!prop.mortgaged) return { ok: false, reason: 'NOT_MORTGAGED' };
  const cost = getUnmortgageCost(tileId);
  if (player.cash < cost) return { ok: false, reason: 'INSUFFICIENT_CASH' };
  return { ok: true };
}

function getNextActivePlayerIndex(players: Player[], fromIndex: number): number {
  const n = players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (fromIndex + offset) % n;
    if (!players[idx].bankrupt) return idx;
  }
  return fromIndex;
}

function checkWinner(state: GameState): boolean {
  const alive = state.players.filter((p) => !p.bankrupt);
  if (alive.length === 1) {
    state.winnerId = alive[0].id;
    state.phase = 'GAME_OVER';
    state.auction = null;
    state.blindAuction = null;
    state.debt = null;
    state.pendingCard = null;
    state.pendingTrade = null;
    addLog(state, 'GAME_WON', { player: alive[0].name });
    return true;
  }
  return false;
}

function finishLanding(state: GameState): void {
  if (checkWinner(state)) return;
  if (state.canRollAgain && !getCurrentPlayer(state).inJail) {
    state.phase = 'WAITING_ROLL';
  } else {
    state.phase = 'TURN_END';
  }
}

function sendPlayerToJail(state: GameState, player: Player): void {
  const from = player.position;
  player.position = 10;
  player.inJail = true;
  player.jailTurns = 0;
  state.canRollAgain = false;
  state.doublesCount = 0;
  state.lastMove = {
    playerId: player.id,
    from,
    to: 10,
    steps: 0,
    direction: 1,
    timestamp: Date.now(),
  };
  addLog(state, 'WENT_TO_JAIL', { player: player.name });
  state.phase = 'TURN_END';
}

function chargePlayer(
  state: GameState,
  debtor: Player,
  creditorId: string | null,
  amount: number,
  reason: 'RENT' | 'TAX' | 'CARD' | 'JAIL_FINE' | 'PAY_EACH',
  nextPhase: 'TURN_END' | 'WAITING_ROLL',
  perPlayerAmount?: number,
): void {
  if (amount <= 0) {
    state.phase = nextPhase;
    return;
  }
  if (debtor.cash >= amount) {
    debtor.cash -= amount;
    if (reason === 'PAY_EACH' && perPlayerAmount) {
      for (const other of state.players) {
        if (other.id !== debtor.id && !other.bankrupt) {
          other.cash += perPlayerAmount;
        }
      }
    } else if (creditorId) {
      const creditor = getPlayer(state, creditorId);
      if (creditor && !creditor.bankrupt) {
        creditor.cash += amount;
      }
    } else if (state.rules.freeParkingJackpot && (reason === 'TAX' || reason === 'CARD')) {
      state.freeParkingPot += amount;
    }
    state.phase = nextPhase;
  } else {
    state.debt = {
      debtorId: debtor.id,
      creditorId,
      amount,
      reason,
      perPlayerAmount,
      nextPhase,
    };
    state.phase = 'DEBT_RESOLUTION';
    addLog(state, 'DEBT_ENTERED', { player: debtor.name, amount });
  }
}

function movePlayerTo(
  state: GameState,
  player: Player,
  targetTileId: number,
  collectGo: boolean,
  diceTotal: number,
  direction: 1 | -1 = 1,
  rng: () => number = Math.random,
): void {
  const from = player.position;
  const steps =
    direction === 1 ? (targetTileId - from + 40) % 40 : (from - targetTileId + 40) % 40;
  if (direction === 1 && collectGo && from + steps >= 40 && steps > 0) {
    player.cash += 200;
    addLog(state, 'PASSED_GO', { player: player.name, amount: 200 });
    if (state.rules.enablePowerCards && player.powerCards.length < 3) {
      const card = drawRandomPowerCard(rng, state.turnNumber);
      player.powerCards.push(card);
      addLog(state, 'POWER_CARD_GAINED', { player: player.name });
    }
  }
  player.position = targetTileId;
  state.lastMove = {
    playerId: player.id,
    from,
    to: targetTileId,
    steps,
    direction,
    timestamp: Date.now(),
  };
  resolveLanding(state, player, diceTotal);
}

function drawCard(state: GameState, deck: 'CHANCE' | 'COMMUNITY_CHEST', player: Player): void {
  const list = deck === 'CHANCE' ? state.chanceDeck : state.communityChestDeck;
  if (list.length === 0) {
    finishLanding(state);
    return;
  }
  const cardId = list.shift()!;
  const card = ALL_CARDS_BY_ID[cardId];
  if (card.effect.kind !== 'GET_OUT_OF_JAIL_FREE') {
    list.push(cardId);
  }
  state.pendingCard = { card, playerId: player.id };
  state.phase = 'CARD_REVEAL';
  addLog(state, 'DREW_CARD', { player: player.name, deck });
}

function resolveLanding(state: GameState, player: Player, diceTotal: number): void {
  const tile = getTile(player.position);

  if (tile.type === 'GO' || tile.type === 'JAIL') {
    state.pendingRentOverride = null;
    finishLanding(state);
    return;
  }

  if (tile.type === 'FREE_PARKING') {
    state.pendingRentOverride = null;
    if (state.rules.freeParkingJackpot && state.freeParkingPot > 0) {
      const pot = state.freeParkingPot;
      player.cash += pot;
      state.freeParkingPot = 0;
      addLog(state, 'FREE_PARKING_JACKPOT', { player: player.name, amount: pot });
    }
    finishLanding(state);
    return;
  }

  if (tile.type === 'GO_TO_JAIL') {
    state.pendingRentOverride = null;
    sendPlayerToJail(state, player);
    return;
  }

  if (tile.type === 'TAX') {
    state.pendingRentOverride = null;
    const tax = state.activeMarketEvent?.kind === 'TAX_HOLIDAY' ? 0 : (tile.taxAmount ?? 0);
    if (tax === 0) {
      finishLanding(state);
      return;
    }
    addLog(state, 'PAID_TAX', { player: player.name, tileId: tile.id, amount: tax });
    const nextPhase = state.canRollAgain ? 'WAITING_ROLL' : 'TURN_END';
    chargePlayer(state, player, null, tax, 'TAX', nextPhase);
    return;
  }

  if (tile.type === 'CHANCE') {
    state.pendingRentOverride = null;
    drawCard(state, 'CHANCE', player);
    return;
  }

  if (tile.type === 'COMMUNITY_CHEST') {
    state.pendingRentOverride = null;
    drawCard(state, 'COMMUNITY_CHEST', player);
    return;
  }

  // Ownable tile: PROPERTY, RAILROAD, UTILITY
  const prop = state.properties[tile.id];
  if (!prop.ownerId) {
    state.pendingRentOverride = null;
    state.phase = 'LANDED_DECISION';
    return;
  }

  if (prop.ownerId === player.id || prop.mortgaged) {
    state.pendingRentOverride = null;
    finishLanding(state);
    return;
  }

  const owner = getPlayer(state, prop.ownerId);
  if (!owner || owner.bankrupt) {
    state.pendingRentOverride = null;
    finishLanding(state);
    return;
  }

  const rent = calculateRent(state, tile.id, diceTotal, state.pendingRentOverride);
  state.pendingRentOverride = null;

  if (rent <= 0) {
    finishLanding(state);
    return;
  }

  // Passive RENT_SHIELD power card auto-blocks rent!
  const shieldIdx = player.powerCards.findIndex((c) => c.kind === 'RENT_SHIELD');
  if (shieldIdx >= 0) {
    player.powerCards.splice(shieldIdx, 1);
    addLog(state, 'POWER_RENT_SHIELD', {
      player: player.name,
      tileId: tile.id,
      amount: rent,
    });
    finishLanding(state);
    return;
  }

  addLog(state, 'PAID_RENT', {
    player: player.name,
    owner: owner.name,
    tileId: tile.id,
    amount: rent,
  });
  const nextPhase = state.canRollAgain ? 'WAITING_ROLL' : 'TURN_END';
  chargePlayer(state, player, owner.id, rent, 'RENT', nextPhase);
}

function advanceTurn(state: GameState, rng: () => number = Math.random): void {
  if (checkWinner(state)) return;
  const prevIndex = state.currentPlayerIndex;
  const nextIndex = getNextActivePlayerIndex(state.players, prevIndex);
  state.currentPlayerIndex = nextIndex;
  state.doublesCount = 0;
  state.canRollAgain = false;
  state.phase = 'WAITING_ROLL';
  state.turnNumber += 1;

  // Detect new full round
  if (nextIndex <= prevIndex) {
    state.roundNumber += 1;

    // Tick frozen property timers
    for (const prop of Object.values(state.properties)) {
      if (prop.frozenRounds > 0) prop.frozenRounds -= 1;
    }

    // Tick active market event
    if (state.activeMarketEvent) {
      state.activeMarketEvent.roundsLeft -= 1;
      if (state.activeMarketEvent.roundsLeft <= 0) {
        state.activeMarketEvent = null;
      }
    }

    // Trigger new market event every 5 rounds if enabled
    if (state.rules.enableMarketEvents && state.roundNumber % 5 === 0) {
      const kind = ALL_MARKET_EVENTS[Math.floor(rng() * ALL_MARKET_EVENTS.length)];
      state.activeMarketEvent = { kind, roundsLeft: 1 };
      addLog(state, 'MARKET_EVENT_STARTED', { event: kind });
    }
  }
}

function resolveBlindAuctionInternal(state: GameState): void {
  const ba = state.blindAuction;
  if (!ba) return;

  let bestBidderId: string | null = null;
  let bestBid = 0;

  for (const bidderId of ba.eligibleBidderIds) {
    const bid = ba.bids[bidderId] ?? 0;
    if (bid >= 10 && bid > bestBid) {
      const p = getPlayer(state, bidderId);
      if (p && !p.bankrupt && p.cash >= bid) {
        bestBid = bid;
        bestBidderId = bidderId;
      }
    }
  }

  if (bestBidderId && bestBid > 0) {
    const winner = getPlayer(state, bestBidderId)!;
    winner.cash -= bestBid;
    state.properties[ba.tileId].ownerId = winner.id;
    addLog(state, 'AUCTION_WON', {
      player: winner.name,
      tileId: ba.tileId,
      amount: bestBid,
    });
  } else {
    addLog(state, 'AUCTION_NO_WINNER', { tileId: ba.tileId });
  }

  state.blindAuction = null;
  finishLanding(state);
}

function isAssetManagementAllowed(state: GameState, playerId: string): boolean {
  if (state.phase === 'WAITING_ROLL' || state.phase === 'TURN_END') {
    return getCurrentPlayer(state).id === playerId;
  }
  if (state.phase === 'DEBT_RESOLUTION') {
    return state.debt?.debtorId === playerId;
  }
  return false;
}

export function applyAction(
  prevState: GameState,
  action: GameAction,
  rng: () => number = Math.random,
): ActionResult {
  const fail = (error: string): ActionResult => ({ ok: false, state: prevState, error });

  if (prevState.phase === 'GAME_OVER') {
    return fail('GAME_ALREADY_OVER');
  }

  const state: GameState = structuredClone(prevState);
  const currentPlayer = getCurrentPlayer(state);
  const actor = getPlayer(state, action.playerId);
  if (!actor || actor.bankrupt) {
    return fail('INVALID_ACTOR');
  }

  switch (action.type) {
    case 'ROLL_DICE': {
      if (state.phase !== 'WAITING_ROLL') return fail('WRONG_PHASE');
      if (currentPlayer.id !== action.playerId) return fail('NOT_YOUR_TURN');
      if (state.pendingTrade) return fail('PENDING_TRADE_EXISTS');

      const d1 = Math.floor(rng() * 6) + 1;
      const d2 = Math.floor(rng() * 6) + 1;
      const total = d1 + d2;
      const isDoubles = d1 === d2;
      state.dice = [d1, d2];
      addLog(state, 'ROLLED_DICE', { player: actor.name, d1, d2, total });

      if (actor.inJail) {
        if (isDoubles) {
          actor.inJail = false;
          actor.jailTurns = 0;
          state.canRollAgain = false;
          state.doublesCount = 0;
          addLog(state, 'RELEASED_JAIL_DOUBLES', { player: actor.name });
          movePlayerTo(state, actor, (actor.position + total) % 40, true, total);
          return { ok: true, state };
        }
        actor.jailTurns += 1;
        if (actor.jailTurns >= 3) {
          // Must pay $50 fine on 3rd failed roll
          if (actor.cash >= 50) {
            actor.cash -= 50;
            if (state.rules.freeParkingJackpot) state.freeParkingPot += 50;
            actor.inJail = false;
            actor.jailTurns = 0;
            state.canRollAgain = false;
            addLog(state, 'RELEASED_JAIL_FINE', { player: actor.name, amount: 50 });
            movePlayerTo(state, actor, (actor.position + total) % 40, true, total);
          } else {
            actor.jailTurns = 2;
            chargePlayer(state, actor, null, 50, 'JAIL_FINE', 'WAITING_ROLL');
          }
          return { ok: true, state };
        }
        addLog(state, 'STAYED_IN_JAIL', { player: actor.name, turns: actor.jailTurns });
        state.canRollAgain = false;
        state.phase = 'TURN_END';
        return { ok: true, state };
      }

      if (isDoubles) {
        state.doublesCount += 1;
        if (state.doublesCount >= 3) {
          addLog(state, 'THREE_DOUBLES_JAIL', { player: actor.name });
          sendPlayerToJail(state, actor);
          return { ok: true, state };
        }
        state.canRollAgain = true;
        addLog(state, 'ROLLED_DOUBLES_EXTRA', { player: actor.name });
      } else {
        state.canRollAgain = false;
      }

      const targetTile = (actor.position + total) % 40;
      movePlayerTo(state, actor, targetTile, true, total);
      return { ok: true, state };
    }

    case 'PAY_JAIL_FINE': {
      if (state.phase !== 'WAITING_ROLL') return fail('WRONG_PHASE');
      if (currentPlayer.id !== action.playerId) return fail('NOT_YOUR_TURN');
      if (!actor.inJail) return fail('NOT_IN_JAIL');
      if (actor.cash < 50) return fail('INSUFFICIENT_CASH');

      actor.cash -= 50;
      if (state.rules.freeParkingJackpot) state.freeParkingPot += 50;
      actor.inJail = false;
      actor.jailTurns = 0;
      addLog(state, 'RELEASED_JAIL_FINE', { player: actor.name, amount: 50 });
      return { ok: true, state };
    }

    case 'USE_JAIL_CARD': {
      if (state.phase !== 'WAITING_ROLL') return fail('WRONG_PHASE');
      if (currentPlayer.id !== action.playerId) return fail('NOT_YOUR_TURN');
      if (!actor.inJail) return fail('NOT_IN_JAIL');
      if (actor.getOutOfJailCards.length === 0) return fail('NO_JAIL_CARD');

      const deck = actor.getOutOfJailCards.shift()!;
      if (deck === 'CHANCE') {
        state.chanceDeck.push('ch_jail_free');
      } else {
        state.communityChestDeck.push('cc_jail_free');
      }
      actor.inJail = false;
      actor.jailTurns = 0;
      addLog(state, 'RELEASED_JAIL_CARD', { player: actor.name });
      return { ok: true, state };
    }

    case 'BUY_PROPERTY': {
      if (state.phase !== 'LANDED_DECISION') return fail('WRONG_PHASE');
      if (currentPlayer.id !== action.playerId) return fail('NOT_YOUR_TURN');
      const tile = getTile(actor.position);
      const prop = state.properties[tile.id];
      if (!prop || prop.ownerId !== null || !tile.price) return fail('NOT_FOR_SALE');
      if (actor.cash < tile.price) return fail('INSUFFICIENT_CASH');

      actor.cash -= tile.price;
      prop.ownerId = actor.id;
      addLog(state, 'BOUGHT_PROPERTY', {
        player: actor.name,
        tileId: tile.id,
        amount: tile.price,
      });
      finishLanding(state);
      return { ok: true, state };
    }

    case 'START_AUCTION': {
      if (state.phase !== 'LANDED_DECISION') return fail('WRONG_PHASE');
      if (currentPlayer.id !== action.playerId) return fail('NOT_YOUR_TURN');
      const tile = getTile(actor.position);
      const prop = state.properties[tile.id];
      if (!prop || prop.ownerId !== null) return fail('NOT_FOR_SALE');

      const activeBidders: string[] = [];
      for (let i = 0; i < state.players.length; i++) {
        const idx = (state.currentPlayerIndex + i) % state.players.length;
        const candidate = state.players[idx];
        if (!candidate.bankrupt && candidate.cash >= 10) {
          activeBidders.push(candidate.id);
        }
      }

      if (activeBidders.length === 0) {
        addLog(state, 'AUCTION_NO_WINNER', { tileId: tile.id });
        finishLanding(state);
        return { ok: true, state };
      }

      if (state.rules.enableBlindAuction) {
        const bids: Record<string, number | null> = {};
        for (const id of activeBidders) bids[id] = null;
        state.blindAuction = {
          tileId: tile.id,
          eligibleBidderIds: activeBidders,
          bids,
          endsAt: Date.now() + 10_000,
          revealed: false,
          winnerId: null,
          winningBid: 0,
        };
        state.phase = 'BLIND_AUCTION';
        addLog(state, 'BLIND_AUCTION_STARTED', { tileId: tile.id });
        return { ok: true, state };
      }

      state.auction = {
        tileId: tile.id,
        currentBid: 0,
        highestBidderId: null,
        activeBidderIds: activeBidders,
        currentBidderIndex: 0,
      };
      state.phase = 'AUCTION';
      addLog(state, 'STARTED_AUCTION', { tileId: tile.id });
      return { ok: true, state };
    }

    case 'PLACE_BID': {
      if (state.phase !== 'AUCTION' || !state.auction) return fail('WRONG_PHASE');
      const auction = state.auction;
      const expectedBidderId = auction.activeBidderIds[auction.currentBidderIndex];
      if (expectedBidderId !== action.playerId) return fail('NOT_YOUR_BID_TURN');
      if (!Number.isInteger(action.amount) || !Number.isFinite(action.amount)) {
        return fail('INVALID_BID_AMOUNT');
      }
      const minBid = auction.currentBid === 0 ? 10 : auction.currentBid + 10;
      if (action.amount < minBid) return fail('BID_TOO_LOW');
      if (action.amount > actor.cash) return fail('INSUFFICIENT_CASH');

      auction.currentBid = action.amount;
      auction.highestBidderId = actor.id;
      addLog(state, 'AUCTION_BID', {
        player: actor.name,
        amount: action.amount,
        tileId: auction.tileId,
      });

      if (auction.activeBidderIds.length === 1) {
        // Only bidder won immediately
        actor.cash -= auction.currentBid;
        state.properties[auction.tileId].ownerId = actor.id;
        addLog(state, 'AUCTION_WON', {
          player: actor.name,
          tileId: auction.tileId,
          amount: auction.currentBid,
        });
        state.auction = null;
        finishLanding(state);
        return { ok: true, state };
      }

      auction.currentBidderIndex =
        (auction.currentBidderIndex + 1) % auction.activeBidderIds.length;
      return { ok: true, state };
    }

    case 'PASS_AUCTION': {
      if (state.phase !== 'AUCTION' || !state.auction) return fail('WRONG_PHASE');
      const auction = state.auction;
      const expectedBidderId = auction.activeBidderIds[auction.currentBidderIndex];
      if (expectedBidderId !== action.playerId) return fail('NOT_YOUR_BID_TURN');

      auction.activeBidderIds.splice(auction.currentBidderIndex, 1);
      addLog(state, 'AUCTION_PASS', { player: actor.name, tileId: auction.tileId });

      if (auction.activeBidderIds.length === 0) {
        addLog(state, 'AUCTION_NO_WINNER', { tileId: auction.tileId });
        state.auction = null;
        finishLanding(state);
        return { ok: true, state };
      }

      if (
        auction.activeBidderIds.length === 1 &&
        auction.highestBidderId === auction.activeBidderIds[0]
      ) {
        const winner = getPlayer(state, auction.highestBidderId)!;
        winner.cash -= auction.currentBid;
        state.properties[auction.tileId].ownerId = winner.id;
        addLog(state, 'AUCTION_WON', {
          player: winner.name,
          tileId: auction.tileId,
          amount: auction.currentBid,
        });
        state.auction = null;
        finishLanding(state);
        return { ok: true, state };
      }

      auction.currentBidderIndex = auction.currentBidderIndex % auction.activeBidderIds.length;
      return { ok: true, state };
    }

    case 'SUBMIT_BLIND_BID': {
      if (state.phase !== 'BLIND_AUCTION' || !state.blindAuction) return fail('WRONG_PHASE');
      const ba = state.blindAuction;
      if (!ba.eligibleBidderIds.includes(action.playerId)) return fail('NOT_ELIGIBLE_BIDDER');
      if (ba.bids[action.playerId] !== null) return fail('ALREADY_SUBMITTED');
      if (!Number.isInteger(action.amount) || !Number.isFinite(action.amount)) {
        return fail('INVALID_BID_AMOUNT');
      }
      if (action.amount !== 0 && (action.amount < 10 || action.amount > actor.cash)) {
        return fail('INVALID_BID_AMOUNT');
      }

      ba.bids[action.playerId] = action.amount;
      const allDone = ba.eligibleBidderIds.every((id) => ba.bids[id] !== null);
      if (allDone) {
        resolveBlindAuctionInternal(state);
      }
      return { ok: true, state };
    }

    case 'RESOLVE_BLIND_AUCTION': {
      if (state.phase !== 'BLIND_AUCTION' || !state.blindAuction) return fail('WRONG_PHASE');
      const allSubmitted = state.blindAuction.eligibleBidderIds.every(
        (id) => state.blindAuction!.bids[id] !== null,
      );
      if (!allSubmitted && Date.now() < state.blindAuction.endsAt) {
        return fail('AUCTION_STILL_OPEN');
      }
      resolveBlindAuctionInternal(state);
      return { ok: true, state };
    }

    case 'USE_POWER_CARD': {
      if (!state.rules.enablePowerCards) return fail('POWER_CARDS_DISABLED');
      if (state.phase !== 'WAITING_ROLL' && state.phase !== 'TURN_END') {
        return fail('WRONG_PHASE');
      }
      if (currentPlayer.id !== action.playerId) return fail('NOT_YOUR_TURN');

      const cardIdx = actor.powerCards.findIndex((c) => c.id === action.cardId);
      if (cardIdx < 0) return fail('CARD_NOT_FOUND');
      const card = actor.powerCards[cardIdx];

      switch (card.kind) {
        case 'RENT_SHIELD':
          return fail('PASSIVE_CARD');
        case 'FREEZE_TILE': {
          const tid = action.targetTileId;
          if (typeof tid !== 'number') return fail('MISSING_TARGET');
          const prop = state.properties[tid];
          if (!prop || !prop.ownerId || prop.ownerId === actor.id || prop.mortgaged) {
            return fail('INVALID_TARGET_TILE');
          }
          prop.frozenRounds = 2;
          actor.powerCards.splice(cardIdx, 1);
          addLog(state, 'POWER_FREEZE_TILE', { player: actor.name, tileId: tid });
          return { ok: true, state };
        }
        case 'SWAP_POSITION': {
          if (actor.inJail) return fail('CANNOT_SWAP_IN_JAIL');
          const target = action.targetPlayerId ? getPlayer(state, action.targetPlayerId) : null;
          if (!target || target.bankrupt || target.id === actor.id || target.inJail) {
            return fail('INVALID_TARGET_PLAYER');
          }
          const tmp = actor.position;
          actor.position = target.position;
          target.position = tmp;
          actor.powerCards.splice(cardIdx, 1);
          addLog(state, 'POWER_SWAP_POSITION', { player: actor.name, target: target.name });
          return { ok: true, state };
        }
        case 'HALF_BUILD': {
          if (actor.halfBuildActive) return fail('ALREADY_ACTIVE');
          actor.halfBuildActive = true;
          actor.powerCards.splice(cardIdx, 1);
          addLog(state, 'POWER_HALF_BUILD', { player: actor.name });
          return { ok: true, state };
        }
        case 'WEALTH_TAX': {
          const others = state.players.filter((p) => p.id !== actor.id && !p.bankrupt);
          if (others.length === 0) return fail('NO_TARGETS');
          const richest = others.reduce((a, b) => (b.cash > a.cash ? b : a));
          const amount = Math.min(200, Math.floor(richest.cash * 0.1));
          richest.cash -= amount;
          actor.cash += amount;
          actor.powerCards.splice(cardIdx, 1);
          addLog(state, 'POWER_WEALTH_TAX', {
            player: actor.name,
            target: richest.name,
            amount,
          });
          return { ok: true, state };
        }
      }
    }

    case 'ACKNOWLEDGE_CARD': {
      if (state.phase !== 'CARD_REVEAL' || !state.pendingCard) return fail('WRONG_PHASE');
      if (state.pendingCard.playerId !== action.playerId) return fail('NOT_YOUR_TURN');

      const { card } = state.pendingCard;
      state.pendingCard = null;
      const diceTotal = state.dice ? state.dice[0] + state.dice[1] : 7;
      const nextPhase = state.canRollAgain ? 'WAITING_ROLL' : 'TURN_END';
      const eff = card.effect;

      switch (eff.kind) {
        case 'COLLECT':
          actor.cash += eff.amount;
          finishLanding(state);
          break;
        case 'PAY':
          chargePlayer(state, actor, null, eff.amount, 'CARD', nextPhase);
          break;
        case 'ADVANCE_TO':
          movePlayerTo(state, actor, eff.tileId, eff.collectGo, diceTotal);
          break;
        case 'ADVANCE_NEAREST_RAILROAD': {
          const nextRR =
            RAILROAD_TILE_IDS.find((id) => id > actor.position) ?? RAILROAD_TILE_IDS[0];
          state.pendingRentOverride = { type: 'RAILROAD', multiplier: eff.rentMultiplier };
          movePlayerTo(state, actor, nextRR, true, diceTotal);
          break;
        }
        case 'ADVANCE_NEAREST_UTILITY': {
          const nextUtil =
            UTILITY_TILE_IDS.find((id) => id > actor.position) ?? UTILITY_TILE_IDS[0];
          state.pendingRentOverride = { type: 'UTILITY', multiplier: eff.diceMultiplier };
          movePlayerTo(state, actor, nextUtil, true, diceTotal);
          break;
        }
        case 'GO_BACK': {
          const target = (actor.position - eff.spaces + 40) % 40;
          movePlayerTo(state, actor, target, false, diceTotal, -1);
          break;
        }
        case 'GO_TO_JAIL':
          sendPlayerToJail(state, actor);
          break;
        case 'GET_OUT_OF_JAIL_FREE':
          actor.getOutOfJailCards.push(card.deck);
          finishLanding(state);
          break;
        case 'REPAIRS': {
          let totalCost = 0;
          for (const prop of Object.values(state.properties)) {
            if (prop.ownerId === actor.id) {
              if (prop.houses === 5) totalCost += eff.perHotel;
              else totalCost += prop.houses * eff.perHouse;
            }
          }
          chargePlayer(state, actor, null, totalCost, 'CARD', nextPhase);
          break;
        }
        case 'COLLECT_FROM_EACH': {
          for (const other of state.players) {
            if (other.id !== actor.id && !other.bankrupt) {
              const paid = Math.min(other.cash, eff.amount);
              other.cash -= paid;
              actor.cash += paid;
            }
          }
          finishLanding(state);
          break;
        }
        case 'PAY_EACH': {
          const others = state.players.filter((p) => p.id !== actor.id && !p.bankrupt);
          const total = others.length * eff.amount;
          chargePlayer(state, actor, null, total, 'PAY_EACH', nextPhase, eff.amount);
          break;
        }
      }
      return { ok: true, state };
    }

    case 'BUILD_HOUSE': {
      if (!isAssetManagementAllowed(state, action.playerId) || state.phase === 'DEBT_RESOLUTION') {
        return fail('CANNOT_BUILD_NOW');
      }
      const check = canBuildHouse(state, action.playerId, action.tileId);
      if (!check.ok) return fail(check.reason ?? 'CANNOT_BUILD');

      const tile = getTile(action.tileId);
      const prop = state.properties[action.tileId];
      const cost = getEffectiveBuildCost(state, action.playerId, action.tileId);
      actor.cash -= cost;
      actor.halfBuildActive = false;
      if (prop.houses === 4) {
        prop.houses = 5;
        state.bankHotels -= 1;
        state.bankHouses += 4;
        addLog(state, 'BUILT_HOTEL', { player: actor.name, tileId: tile.id });
      } else {
        prop.houses += 1;
        state.bankHouses -= 1;
        addLog(state, 'BUILT_HOUSE', {
          player: actor.name,
          tileId: tile.id,
          houses: prop.houses,
        });
      }
      return { ok: true, state };
    }

    case 'SELL_HOUSE': {
      if (!isAssetManagementAllowed(state, action.playerId)) {
        return fail('CANNOT_SELL_NOW');
      }
      const check = canSellHouse(state, action.playerId, action.tileId);
      if (!check.ok) return fail(check.reason ?? 'CANNOT_SELL');

      const tile = getTile(action.tileId);
      const prop = state.properties[action.tileId];
      const refund = Math.floor((tile.houseCost ?? 0) / 2);
      actor.cash += refund;
      if (prop.houses === 5) {
        prop.houses = 4;
        state.bankHotels += 1;
        state.bankHouses = Math.max(0, state.bankHouses - 4);
        addLog(state, 'SOLD_HOTEL', { player: actor.name, tileId: tile.id, amount: refund });
      } else {
        prop.houses -= 1;
        state.bankHouses += 1;
        addLog(state, 'SOLD_HOUSE', { player: actor.name, tileId: tile.id, amount: refund });
      }
      return { ok: true, state };
    }

    case 'MORTGAGE_PROPERTY': {
      if (!isAssetManagementAllowed(state, action.playerId)) {
        return fail('CANNOT_MORTGAGE_NOW');
      }
      const check = canMortgage(state, action.playerId, action.tileId);
      if (!check.ok) return fail(check.reason ?? 'CANNOT_MORTGAGE');

      const tile = getTile(action.tileId);
      const prop = state.properties[action.tileId];
      prop.mortgaged = true;
      actor.cash += tile.mortgageValue ?? 0;
      addLog(state, 'MORTGAGED', {
        player: actor.name,
        tileId: tile.id,
        amount: tile.mortgageValue ?? 0,
      });
      return { ok: true, state };
    }

    case 'UNMORTGAGE_PROPERTY': {
      if (!isAssetManagementAllowed(state, action.playerId) || state.phase === 'DEBT_RESOLUTION') {
        return fail('CANNOT_UNMORTGAGE_NOW');
      }
      const check = canUnmortgage(state, action.playerId, action.tileId);
      if (!check.ok) return fail(check.reason ?? 'CANNOT_UNMORTGAGE');

      const cost = getUnmortgageCost(action.tileId);
      const prop = state.properties[action.tileId];
      actor.cash -= cost;
      prop.mortgaged = false;
      addLog(state, 'UNMORTGAGED', { player: actor.name, tileId: action.tileId, amount: cost });
      return { ok: true, state };
    }

    case 'PROPOSE_TRADE': {
      if (
        state.phase !== 'WAITING_ROLL' &&
        state.phase !== 'TURN_END' &&
        state.phase !== 'DEBT_RESOLUTION'
      ) {
        return fail('CANNOT_TRADE_NOW');
      }
      if (state.pendingTrade) return fail('TRADE_ALREADY_PENDING');
      const target = getPlayer(state, action.toPlayerId);
      if (!target || target.bankrupt || target.id === actor.id) return fail('INVALID_TRADE_TARGET');
      if (
        !Number.isInteger(action.offerCash) ||
        !Number.isInteger(action.requestCash) ||
        !Number.isInteger(action.offerJailCards) ||
        !Number.isInteger(action.requestJailCards) ||
        action.offerCash < 0 ||
        action.requestCash < 0
      ) {
        return fail('INVALID_CASH');
      }
      if (action.offerCash > actor.cash || action.requestCash > target.cash) {
        return fail('INSUFFICIENT_CASH');
      }
      if (
        action.offerJailCards < 0 ||
        action.requestJailCards < 0 ||
        action.offerJailCards > actor.getOutOfJailCards.length ||
        action.requestJailCards > target.getOutOfJailCards.length
      ) {
        return fail('INVALID_JAIL_CARDS');
      }

      const validateTiles = (tileIds: number[], ownerId: string): boolean => {
        for (const id of tileIds) {
          const prop = state.properties[id];
          const tile = BOARD_TILES[id];
          if (!prop || prop.ownerId !== ownerId) return false;
          if (tile.colorGroup) {
            const groupIds = COLOR_GROUP_TILES[tile.colorGroup];
            if (groupIds.some((gid) => state.properties[gid].houses > 0)) return false;
          }
        }
        return true;
      };

      if (!validateTiles(action.offerTileIds, actor.id)) return fail('INVALID_OFFER_TILES');
      if (!validateTiles(action.requestTileIds, target.id)) return fail('INVALID_REQUEST_TILES');

      const hasAnything =
        action.offerCash > 0 ||
        action.requestCash > 0 ||
        action.offerTileIds.length > 0 ||
        action.requestTileIds.length > 0 ||
        action.offerJailCards > 0 ||
        action.requestJailCards > 0;
      if (!hasAnything) return fail('EMPTY_TRADE');

      state.pendingTrade = {
        id: `trade_${Date.now()}`,
        fromPlayerId: actor.id,
        toPlayerId: target.id,
        offerCash: action.offerCash,
        requestCash: action.requestCash,
        offerTileIds: [...new Set(action.offerTileIds)],
        requestTileIds: [...new Set(action.requestTileIds)],
        offerJailCards: action.offerJailCards,
        requestJailCards: action.requestJailCards,
      };
      addLog(state, 'TRADE_PROPOSED', { from: actor.name, to: target.name });
      return { ok: true, state };
    }

    case 'CANCEL_TRADE': {
      if (!state.pendingTrade) return fail('NO_PENDING_TRADE');
      if (state.pendingTrade.fromPlayerId !== action.playerId) return fail('NOT_TRADE_OWNER');
      state.pendingTrade = null;
      return { ok: true, state };
    }

    case 'RESPOND_TRADE': {
      if (!state.pendingTrade) return fail('NO_PENDING_TRADE');
      const trade = state.pendingTrade;
      if (trade.toPlayerId !== action.playerId) return fail('NOT_TRADE_RECIPIENT');

      const from = getPlayer(state, trade.fromPlayerId)!;
      const to = getPlayer(state, trade.toPlayerId)!;
      state.pendingTrade = null;

      if (!action.accept) {
        addLog(state, 'TRADE_REJECTED', { from: from.name, to: to.name });
        return { ok: true, state };
      }

      if (from.cash < trade.offerCash || to.cash < trade.requestCash) {
        return fail('INSUFFICIENT_CASH');
      }
      if (
        from.getOutOfJailCards.length < trade.offerJailCards ||
        to.getOutOfJailCards.length < trade.requestJailCards
      ) {
        return fail('INVALID_JAIL_CARDS');
      }

      const verifyStillTradable = (tileIds: number[], ownerId: string): boolean => {
        for (const id of tileIds) {
          const prop = state.properties[id];
          const tile = BOARD_TILES[id];
          if (!prop || prop.ownerId !== ownerId) return false;
          if (tile.colorGroup) {
            const groupIds = COLOR_GROUP_TILES[tile.colorGroup];
            if (groupIds.some((gid) => state.properties[gid].houses > 0)) return false;
          }
        }
        return true;
      };

      if (
        !verifyStillTradable(trade.offerTileIds, from.id) ||
        !verifyStillTradable(trade.requestTileIds, to.id)
      ) {
        return fail('TILES_NO_LONGER_TRADABLE');
      }

      from.cash = from.cash - trade.offerCash + trade.requestCash;
      to.cash = to.cash - trade.requestCash + trade.offerCash;

      for (const id of trade.offerTileIds) {
        state.properties[id].ownerId = to.id;
      }
      for (const id of trade.requestTileIds) {
        state.properties[id].ownerId = from.id;
      }
      for (let i = 0; i < trade.offerJailCards; i++) {
        const card = from.getOutOfJailCards.shift();
        if (card) to.getOutOfJailCards.push(card);
      }
      for (let i = 0; i < trade.requestJailCards; i++) {
        const card = to.getOutOfJailCards.shift();
        if (card) from.getOutOfJailCards.push(card);
      }

      addLog(state, 'TRADE_ACCEPTED', { from: from.name, to: to.name });
      return { ok: true, state };
    }

    case 'RESOLVE_DEBT': {
      if (state.phase !== 'DEBT_RESOLUTION' || !state.debt) return fail('WRONG_PHASE');
      if (state.debt.debtorId !== action.playerId) return fail('NOT_DEBTOR');
      if (actor.cash < state.debt.amount) return fail('INSUFFICIENT_CASH');

      const debt = state.debt;
      actor.cash -= debt.amount;
      if (debt.reason === 'PAY_EACH' && debt.perPlayerAmount) {
        for (const other of state.players) {
          if (other.id !== actor.id && !other.bankrupt) {
            other.cash += debt.perPlayerAmount;
          }
        }
      } else if (debt.creditorId) {
        const creditor = getPlayer(state, debt.creditorId);
        if (creditor && !creditor.bankrupt) creditor.cash += debt.amount;
      } else if (
        state.rules.freeParkingJackpot &&
        (debt.reason === 'TAX' || debt.reason === 'CARD' || debt.reason === 'JAIL_FINE')
      ) {
        state.freeParkingPot += debt.amount;
      }

      if (debt.reason === 'JAIL_FINE') {
        actor.inJail = false;
        actor.jailTurns = 0;
      }

      state.debt = null;
      addLog(state, 'DEBT_PAID', { player: actor.name, amount: debt.amount });
      state.phase = debt.nextPhase;
      return { ok: true, state };
    }

    case 'DECLARE_BANKRUPTCY': {
      const canBankrupt =
        (state.phase === 'DEBT_RESOLUTION' && state.debt?.debtorId === action.playerId) ||
        ((state.phase === 'WAITING_ROLL' || state.phase === 'TURN_END') &&
          currentPlayer.id === action.playerId);
      if (!canBankrupt) return fail('CANNOT_BANKRUPT_NOW');

      const creditorId = state.debt?.debtorId === actor.id ? state.debt.creditorId : null;
      const creditor = creditorId ? getPlayer(state, creditorId) : null;

      // Always liquidate houses/hotels back to bank at 50% value per classic Monopoly rules
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId === actor.id && prop.houses > 0) {
          const tile = getTile(prop.tileId);
          const halfHouse = Math.floor((tile.houseCost ?? 0) / 2);
          actor.cash += prop.houses * halfHouse;
          if (prop.houses === 5) {
            state.bankHotels += 1;
          } else {
            state.bankHouses += prop.houses;
          }
          prop.houses = 0;
        }
      }

      if (creditor && !creditor.bankrupt) {
        creditor.cash += Math.max(0, actor.cash);
        for (const prop of Object.values(state.properties)) {
          if (prop.ownerId === actor.id) {
            prop.ownerId = creditor.id;
          }
        }
        creditor.getOutOfJailCards.push(...actor.getOutOfJailCards);
        addLog(state, 'BANKRUPT_TO_PLAYER', { player: actor.name, creditor: creditor.name });
      } else {
        for (const prop of Object.values(state.properties)) {
          if (prop.ownerId === actor.id) {
            prop.ownerId = null;
            prop.houses = 0;
            prop.mortgaged = false;
            prop.frozenRounds = 0;
          }
        }
        for (const deck of actor.getOutOfJailCards) {
          if (deck === 'CHANCE') state.chanceDeck.push('ch_jail_free');
          else state.communityChestDeck.push('cc_jail_free');
        }
        addLog(state, 'BANKRUPT_TO_BANK', { player: actor.name });
      }

      actor.cash = 0;
      actor.getOutOfJailCards = [];
      actor.powerCards = [];
      actor.halfBuildActive = false;
      actor.bankrupt = true;
      state.debt = null;
      state.blindAuction = null;
      state.pendingTrade = null;
      state.pendingCard = null;

      if (!checkWinner(state)) {
        if (currentPlayer.id === actor.id) {
          advanceTurn(state);
        } else {
          state.phase = 'TURN_END';
        }
      }
      return { ok: true, state };
    }

    case 'END_TURN': {
      if (state.phase !== 'TURN_END') return fail('WRONG_PHASE');
      if (currentPlayer.id !== action.playerId) return fail('NOT_YOUR_TURN');
      if (state.pendingTrade) return fail('PENDING_TRADE_EXISTS');

      advanceTurn(state, rng);
      return { ok: true, state };
    }

    default:
      return fail('UNKNOWN_ACTION');
  }
}
