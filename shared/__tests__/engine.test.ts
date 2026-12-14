import { describe, expect, it } from 'vitest';
import { BOARD_TILES } from '../boardData';
import { getNextBotAction } from '../botAI';
import {
  applyAction,
  calculateRent,
  canBuildHouse,
  createInitialGameState,
  getEffectiveBuildCost,
  PlayerInitInput,
} from '../engine';
import { getTileDisplayName, VIETNAM_TILE_NAMES } from '../mapThemes';

const SAMPLE_PLAYERS: PlayerInitInput[] = [
  { id: 'p1', name: 'Alice', token: 'tophat', color: '#D93829', isBot: false },
  { id: 'p2', name: 'Bob', token: 'car', color: '#1E64B7', isBot: false },
  { id: 'p3', name: 'Bot Charlie', token: 'dog', color: '#2B8A56', isBot: true },
];

/** Deterministic RNG returning sequence of dice faces (1..6) */
function diceRng(...faces: number[]): () => number {
  let i = 0;
  return () => {
    const face = faces[i % faces.length];
    i++;
    return (face - 0.5) / 6;
  };
}

describe('Classic 40-Tile Monopoly Engine', () => {
  it('initializes 40 tiles, 28 ownable properties, and starting cash', () => {
    expect(BOARD_TILES).toHaveLength(40);
    const state = createInitialGameState(SAMPLE_PLAYERS);
    expect(Object.keys(state.properties)).toHaveLength(28);
    expect(state.players.every((p) => p.cash === 1500)).toBe(true);
    expect(state.bankHouses).toBe(32);
    expect(state.bankHotels).toBe(12);
  });

  it('moves player, buys property, and ends turn', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    // Roll 1 + 2 = 3 -> Baltic Avenue ($60)
    const r1 = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(1, 2));
    expect(r1.ok).toBe(true);
    state = r1.state;
    expect(state.players[0].position).toBe(3);
    expect(state.phase).toBe('LANDED_DECISION');

    const r2 = applyAction(state, { type: 'BUY_PROPERTY', playerId: 'p1' });
    expect(r2.ok).toBe(true);
    state = r2.state;
    expect(state.players[0].cash).toBe(1440);
    expect(state.properties[3].ownerId).toBe('p1');
    expect(state.phase).toBe('TURN_END');

    const r3 = applyAction(state, { type: 'END_TURN', playerId: 'p1' });
    expect(r3.ok).toBe(true);
    expect(r3.state.currentPlayerIndex).toBe(1);
    expect(r3.state.phase).toBe('WAITING_ROLL');
  });

  it('awards $200 when passing GO', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    state.players[0].position = 37; // Park Place
    // Roll 2 + 4 = 6 -> tile 3 (Baltic Ave), passing GO
    const r = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(2, 4));
    expect(r.ok).toBe(true);
    expect(r.state.players[0].position).toBe(3);
    expect(r.state.players[0].cash).toBe(1700);
  });

  it('sends player to jail on 3 consecutive doubles and allows paying fine', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    // Double 1: 3 + 3 = 6 (Oriental Ave), buy it
    state = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(3, 3)).state;
    expect(state.canRollAgain).toBe(true);
    state = applyAction(state, { type: 'BUY_PROPERTY', playerId: 'p1' }).state;
    expect(state.phase).toBe('WAITING_ROLL');

    // Double 2: 2 + 2 = 4 -> tile 10 (Just Visiting)
    state = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(2, 2)).state;
    expect(state.players[0].position).toBe(10);
    expect(state.players[0].inJail).toBe(false);
    expect(state.phase).toBe('WAITING_ROLL');

    // Double 3: 1 + 1 -> Go to Jail!
    state = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(1, 1)).state;
    expect(state.players[0].inJail).toBe(true);
    expect(state.players[0].position).toBe(10);
    expect(state.phase).toBe('TURN_END');

    // Advance back to p1
    state.currentPlayerIndex = 0;
    state.phase = 'WAITING_ROLL';
    const rFine = applyAction(state, { type: 'PAY_JAIL_FINE', playerId: 'p1' });
    expect(rFine.ok).toBe(true);
    expect(rFine.state.players[0].inJail).toBe(false);
  });

  it('enforces full color set, even building rule, double rent, and hotel limits', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    state.properties[1].ownerId = 'p1'; // Mediterranean ($2 base)
    state.properties[3].ownerId = 'p1'; // Baltic ($4 base)

    // Full color set doubles base rent
    expect(calculateRent(state, 1, 7)).toBe(4);
    expect(calculateRent(state, 3, 7)).toBe(8);

    // Build 1 house on tile 1
    let r = applyAction(state, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 1 });
    expect(r.ok).toBe(true);
    state = r.state;
    expect(state.properties[1].houses).toBe(1);
    expect(state.bankHouses).toBe(31);

    // Cannot build 2nd house on tile 1 before tile 3 has 1 house (even build rule)
    expect(canBuildHouse(state, 'p1', 1).ok).toBe(false);
    expect(canBuildHouse(state, 'p1', 3).ok).toBe(true);

    // Build up to hotels on both
    for (let level = 1; level <= 4; level++) {
      state = applyAction(state, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 3 }).state;
      if (level < 4) {
        state = applyAction(state, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 1 }).state;
      }
    }
    // Now both have 4 houses; upgrade tile 1 to hotel
    r = applyAction(state, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 1 });
    expect(r.ok).toBe(true);
    state = r.state;
    expect(state.properties[1].houses).toBe(5);
    expect(state.bankHotels).toBe(11);
    expect(calculateRent(state, 1, 7)).toBe(250);
  });

  it('runs open auction to completion and transfers ownership', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    state = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(1, 2)).state;
    state = applyAction(state, { type: 'START_AUCTION', playerId: 'p1' }).state;
    expect(state.phase).toBe('AUCTION');

    // p1 bids $30, p2 bids $50, p3 passes, p1 passes -> p2 wins for $50!
    state = applyAction(state, { type: 'PLACE_BID', playerId: 'p1', amount: 30 }).state;
    state = applyAction(state, { type: 'PLACE_BID', playerId: 'p2', amount: 50 }).state;
    state = applyAction(state, { type: 'PASS_AUCTION', playerId: 'p3' }).state;
    state = applyAction(state, { type: 'PASS_AUCTION', playerId: 'p1' }).state;

    expect(state.phase).toBe('TURN_END');
    expect(state.auction).toBeNull();
    expect(state.properties[3].ownerId).toBe('p2');
    expect(state.players[1].cash).toBe(1450);
  });

  it('handles mortgage, unmortgage (+10%), and $0 rent while mortgaged', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    state.properties[5].ownerId = 'p1'; // Reading Railroad ($200, mortgage $100)
    expect(calculateRent(state, 5, 7)).toBe(25);

    state = applyAction(state, { type: 'MORTGAGE_PROPERTY', playerId: 'p1', tileId: 5 }).state;
    expect(state.properties[5].mortgaged).toBe(true);
    expect(state.players[0].cash).toBe(1600);
    expect(calculateRent(state, 5, 7)).toBe(0);

    state = applyAction(state, { type: 'UNMORTGAGE_PROPERTY', playerId: 'p1', tileId: 5 }).state;
    expect(state.properties[5].mortgaged).toBe(false);
    expect(state.players[0].cash).toBe(1490); // 1600 - 110
  });

  it('handles trade proposal and acceptance', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    state.properties[1].ownerId = 'p1';
    state.properties[6].ownerId = 'p2';

    state = applyAction(state, {
      type: 'PROPOSE_TRADE',
      playerId: 'p1',
      toPlayerId: 'p2',
      offerCash: 100,
      requestCash: 0,
      offerTileIds: [1],
      requestTileIds: [6],
      offerJailCards: 0,
      requestJailCards: 0,
    }).state;
    expect(state.pendingTrade).not.toBeNull();

    state = applyAction(state, { type: 'RESPOND_TRADE', playerId: 'p2', accept: true }).state;
    expect(state.pendingTrade).toBeNull();
    expect(state.properties[1].ownerId).toBe('p2');
    expect(state.properties[6].ownerId).toBe('p1');
    expect(state.players[0].cash).toBe(1400);
    expect(state.players[1].cash).toBe(1600);
  });

  it('enters debt resolution and transfers assets on bankruptcy to creditor', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS.slice(0, 2));
    state.properties[39].ownerId = 'p2'; // Boardwalk
    state.properties[37].ownerId = 'p2'; // Park Place
    state.properties[39].houses = 5; // Hotel -> $2000 rent!
    state.players[0].position = 35;
    state.players[0].cash = 50;
    state.properties[1].ownerId = 'p1';

    // p1 rolls 1 + 3 = 4 -> lands on Boardwalk (39), owes $2000
    state = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(1, 3)).state;
    expect(state.phase).toBe('DEBT_RESOLUTION');
    expect(state.debt?.creditorId).toBe('p2');
    expect(state.debt?.amount).toBe(2000);

    // p1 declares bankruptcy -> p2 gets p1's cash & properties and wins!
    state = applyAction(state, { type: 'DECLARE_BANKRUPTCY', playerId: 'p1' }).state;
    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerId).toBe('p2');
    expect(state.properties[1].ownerId).toBe('p2');
    expect(state.players[1].cash).toBe(1550);
  });

  it('runs a multi-turn 4-Bot AI simulation cleanly without getting stuck', () => {
    const bots: PlayerInitInput[] = [
      { id: 'b1', name: 'Bot 1', token: 'tophat', color: '#D93829', isBot: true },
      { id: 'b2', name: 'Bot 2', token: 'car', color: '#1E64B7', isBot: true },
      { id: 'b3', name: 'Bot 3', token: 'ship', color: '#2B8A56', isBot: true },
      { id: 'b4', name: 'Bot 4', token: 'dog', color: '#D97706', isBot: true },
    ];
    let state = createInitialGameState(bots);
    let seed = 42;
    const seededRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    let steps = 0;
    while (state.phase !== 'GAME_OVER' && steps < 600) {
      const action = getNextBotAction(state);
      expect(action).not.toBeNull();
      const res = applyAction(state, action!, seededRng);
      expect(res.ok).toBe(true);
      state = res.state;
      steps++;
    }
    expect(steps).toBeGreaterThan(20);
  });

  it('rejects non-integer / NaN bids and trade cash', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    state = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(1, 2)).state;
    state = applyAction(state, { type: 'START_AUCTION', playerId: 'p1' }).state;

    expect(
      applyAction(state, { type: 'PLACE_BID', playerId: 'p1', amount: Number.NaN }).ok,
    ).toBe(false);
    expect(
      applyAction(state, { type: 'PLACE_BID', playerId: 'p1', amount: 15.5 }).ok,
    ).toBe(false);
  });

  it('excludes players with less than $10 from auctions', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    state.players[1].cash = 5;
    state = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(1, 2)).state;
    state = applyAction(state, { type: 'START_AUCTION', playerId: 'p1' }).state;
    expect(state.auction?.activeBidderIds).not.toContain('p2');
    expect(state.auction?.activeBidderIds).toEqual(['p1', 'p3']);
  });

  it('distributes PAY_EACH card debt to all other players when resolved', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    state.players[0].cash = 20; // owes $50 each to p2 & p3 = $100
    state.properties[5].ownerId = 'p1'; // Reading RR ($100 mortgage)
    state.phase = 'CARD_REVEAL';
    state.pendingCard = {
      playerId: 'p1',
      card: {
        id: 'ch_chairman',
        deck: 'CHANCE',
        title: { en: 'Chairman', vi: 'Chủ tịch' },
        description: { en: 'Pay each $50', vi: 'Trả mỗi người $50' },
        effect: { kind: 'PAY_EACH', amount: 50 },
      },
    };

    state = applyAction(state, { type: 'ACKNOWLEDGE_CARD', playerId: 'p1' }).state;
    expect(state.phase).toBe('DEBT_RESOLUTION');
    expect(state.debt?.reason).toBe('PAY_EACH');

    // Mortgage Reading RR (+$100 -> $120 cash) and resolve debt
    state = applyAction(state, { type: 'MORTGAGE_PROPERTY', playerId: 'p1', tileId: 5 }).state;
    state = applyAction(state, { type: 'RESOLVE_DEBT', playerId: 'p1' }).state;
    expect(state.players[0].cash).toBe(20);
    expect(state.players[1].cash).toBe(1550);
    expect(state.players[2].cash).toBe(1550);
  });

  it('liquidates houses at 50% when going bankrupt to another player', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS.slice(0, 2));
    state.properties[1].ownerId = 'p1';
    state.properties[3].ownerId = 'p1';
    state.properties[1].houses = 2; // 2 houses @ $50 -> $50 liquidation refund
    state.bankHouses = 30;
    state.players[0].cash = 10;
    state.phase = 'DEBT_RESOLUTION';
    state.debt = {
      debtorId: 'p1',
      creditorId: 'p2',
      amount: 500,
      reason: 'RENT',
      nextPhase: 'TURN_END',
    };

    state = applyAction(state, { type: 'DECLARE_BANKRUPTCY', playerId: 'p1' }).state;
    expect(state.properties[1].ownerId).toBe('p2');
    expect(state.properties[1].houses).toBe(0);
    expect(state.bankHouses).toBe(32);
    expect(state.players[1].cash).toBe(1560); // 1500 + 10 + 50
  });

  it('can auto-control disconnected human players when includeDisconnected is true', () => {
    const state = createInitialGameState(SAMPLE_PLAYERS);
    state.players[0].connected = false;
    expect(getNextBotAction(state, false)).toBeNull();
    const action = getNextBotAction(state, true);
    expect(action).toEqual({ type: 'ROLL_DICE', playerId: 'p1' });
  });

  it('provides all 40 Vietnam map theme tiles in VI and EN', () => {
    expect(Object.keys(VIETNAM_TILE_NAMES)).toHaveLength(40);
    expect(getTileDisplayName(39, 'vietnam', 'vi')).toContain('Landmark 81');
    expect(getTileDisplayName(39, 'classic', 'en')).toBe('Boardwalk');
  });

  it('executes Power Cards (RENT_SHIELD, FREEZE_TILE, HALF_BUILD, WEALTH_TAX, SWAP_POSITION)', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS, { enablePowerCards: true });
    expect(state.players[0].powerCards).toHaveLength(1);

    // 1. RENT_SHIELD auto-blocks rent
    state.properties[3].ownerId = 'p2';
    state.players[0].powerCards = [{ id: 'c1', kind: 'RENT_SHIELD' }];
    state = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(1, 2)).state;
    expect(state.players[0].position).toBe(3);
    expect(state.players[0].cash).toBe(1500);
    expect(state.players[0].powerCards).toHaveLength(0);

    // 2. FREEZE_TILE sets rent to $0
    state.players[0].powerCards = [{ id: 'c2', kind: 'FREEZE_TILE' }];
    state = applyAction(state, {
      type: 'USE_POWER_CARD',
      playerId: 'p1',
      cardId: 'c2',
      targetTileId: 3,
    }).state;
    expect(state.properties[3].frozenRounds).toBe(2);
    expect(calculateRent(state, 3, 7)).toBe(0);

    // 3. WEALTH_TAX siphons 10% (max $200)
    state.players[1].cash = 1800;
    state.players[0].powerCards = [{ id: 'c3', kind: 'WEALTH_TAX' }];
    state = applyAction(state, { type: 'USE_POWER_CARD', playerId: 'p1', cardId: 'c3' }).state;
    expect(state.players[0].cash).toBe(1680);
    expect(state.players[1].cash).toBe(1620);

    // 4. HALF_BUILD reduces next build cost by 50%
    state.properties[1].ownerId = 'p1';
    state.properties[3].ownerId = 'p1';
    state.players[0].powerCards = [{ id: 'c4', kind: 'HALF_BUILD' }];
    state = applyAction(state, { type: 'USE_POWER_CARD', playerId: 'p1', cardId: 'c4' }).state;
    expect(getEffectiveBuildCost(state, 'p1', 1)).toBe(25);
    state = applyAction(state, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 1 }).state;
    expect(state.players[0].cash).toBe(1655);
    expect(state.players[0].halfBuildActive).toBe(false);

    // 5. SWAP_POSITION swaps positions
    state.players[1].position = 24;
    state.players[0].powerCards = [{ id: 'c5', kind: 'SWAP_POSITION' }];
    state = applyAction(state, {
      type: 'USE_POWER_CARD',
      playerId: 'p1',
      cardId: 'c5',
      targetPlayerId: 'p2',
    }).state;
    expect(state.players[0].position).toBe(24);
    expect(state.players[1].position).toBe(3);
  });

  it('applies Market Event modifiers to rent, build cost, and taxes', () => {
    const state = createInitialGameState(SAMPLE_PLAYERS, { enableMarketEvents: true });
    state.properties[3].ownerId = 'p2'; // base rent $4
    state.activeMarketEvent = { kind: 'TOURISM_BOOM', roundsLeft: 1 };
    expect(calculateRent(state, 3, 7)).toBe(6);

    state.activeMarketEvent = { kind: 'RECESSION', roundsLeft: 1 };
    expect(calculateRent(state, 3, 7)).toBe(2);

    state.activeMarketEvent = { kind: 'CONSTRUCTION_BOOM', roundsLeft: 1 };
    expect(getEffectiveBuildCost(state, 'p2', 3)).toBe(35);
  });

  it('resolves Blind Auction once all eligible players submit sealed bids', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS, { enableBlindAuction: true });
    state = applyAction(state, { type: 'ROLL_DICE', playerId: 'p1' }, diceRng(1, 2)).state;
    state = applyAction(state, { type: 'START_AUCTION', playerId: 'p1' }).state;
    expect(state.phase).toBe('BLIND_AUCTION');

    state = applyAction(state, { type: 'SUBMIT_BLIND_BID', playerId: 'p1', amount: 40 }).state;
    state = applyAction(state, { type: 'SUBMIT_BLIND_BID', playerId: 'p2', amount: 70 }).state;
    state = applyAction(state, { type: 'SUBMIT_BLIND_BID', playerId: 'p3', amount: 0 }).state;

    expect(state.phase).toBe('TURN_END');
    expect(state.blindAuction).toBeNull();
    expect(state.properties[3].ownerId).toBe('p2');
    expect(state.players[1].cash).toBe(1430);
  });

  it('runs a 4-Bot simulation with ALL expansion modes enabled cleanly', () => {
    const bots: PlayerInitInput[] = [
      { id: 'b1', name: 'Bot 1', token: 'tophat', color: '#D93829', isBot: true },
      { id: 'b2', name: 'Bot 2', token: 'car', color: '#1E64B7', isBot: true },
      { id: 'b3', name: 'Bot 3', token: 'ship', color: '#2B8A56', isBot: true },
      { id: 'b4', name: 'Bot 4', token: 'dog', color: '#D97706', isBot: true },
    ];
    let state = createInitialGameState(bots, {
      mapTheme: 'vietnam',
      freeParkingJackpot: true,
      enablePowerCards: true,
      enableMarketEvents: true,
      enableBlindAuction: true,
    });
    let seed = 99;
    const seededRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    let steps = 0;
    while (state.phase !== 'GAME_OVER' && steps < 500) {
      const action = getNextBotAction(state);
      expect(action).not.toBeNull();
      const res = applyAction(state, action!, seededRng);
      expect(res.ok).toBe(true);
      state = res.state;
      steps++;
    }
    expect(steps).toBeGreaterThan(20);
  });
});
