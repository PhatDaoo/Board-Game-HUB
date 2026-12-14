export type Locale = 'vi' | 'en';
export type MapThemeId = 'classic' | 'vietnam';

export interface LocalizedText {
  vi: string;
  en: string;
}

export type PowerCardKind =
  | 'RENT_SHIELD'
  | 'FREEZE_TILE'
  | 'SWAP_POSITION'
  | 'HALF_BUILD'
  | 'WEALTH_TAX';

export interface PowerCardInstance {
  id: string;
  kind: PowerCardKind;
}

export type MarketEventKind =
  | 'TOURISM_BOOM'
  | 'RECESSION'
  | 'CONSTRUCTION_BOOM'
  | 'TAX_HOLIDAY';

export interface ActiveMarketEvent {
  kind: MarketEventKind;
  roundsLeft: number;
}

export type EmoteId = 'clap' | 'laugh' | 'shock' | 'crown' | 'cool' | 'fire';

export type TokenId = 'tophat' | 'car' | 'ship' | 'dog' | 'boot' | 'thimble';

export type TileType =
  | 'GO'
  | 'PROPERTY'
  | 'RAILROAD'
  | 'UTILITY'
  | 'TAX'
  | 'CHANCE'
  | 'COMMUNITY_CHEST'
  | 'JAIL'
  | 'FREE_PARKING'
  | 'GO_TO_JAIL';

export type ColorGroup =
  | 'BROWN'
  | 'LIGHT_BLUE'
  | 'PINK'
  | 'ORANGE'
  | 'RED'
  | 'YELLOW'
  | 'GREEN'
  | 'DARK_BLUE';

export interface BoardTile {
  id: number;
  type: TileType;
  name: LocalizedText;
  shortName: LocalizedText;
  colorGroup?: ColorGroup;
  price?: number;
  /** [base, 1H, 2H, 3H, 4H, hotel] for PROPERTY */
  rents?: [number, number, number, number, number, number];
  houseCost?: number;
  mortgageValue?: number;
  taxAmount?: number;
}

export type CardDeckType = 'CHANCE' | 'COMMUNITY_CHEST';

export type CardEffect =
  | { kind: 'COLLECT'; amount: number }
  | { kind: 'PAY'; amount: number }
  | { kind: 'ADVANCE_TO'; tileId: number; collectGo: boolean }
  | { kind: 'ADVANCE_NEAREST_RAILROAD'; rentMultiplier: number }
  | { kind: 'ADVANCE_NEAREST_UTILITY'; diceMultiplier: number }
  | { kind: 'GO_BACK'; spaces: number }
  | { kind: 'GO_TO_JAIL' }
  | { kind: 'GET_OUT_OF_JAIL_FREE' }
  | { kind: 'REPAIRS'; perHouse: number; perHotel: number }
  | { kind: 'COLLECT_FROM_EACH'; amount: number }
  | { kind: 'PAY_EACH'; amount: number };

export interface CardDefinition {
  id: string;
  deck: CardDeckType;
  title: LocalizedText;
  description: LocalizedText;
  effect: CardEffect;
}

export interface PropertyState {
  tileId: number;
  ownerId: string | null;
  /** 0..4 = houses, 5 = hotel */
  houses: number;
  mortgaged: boolean;
  /** Frozen by FREEZE_TILE power card (rent = $0 while > 0) */
  frozenRounds: number;
}

export interface Player {
  id: string;
  name: string;
  token: TokenId;
  color: string;
  isBot: boolean;
  connected: boolean;
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  getOutOfJailCards: CardDeckType[];
  powerCards: PowerCardInstance[];
  /** Hidden count when other players' cards are redacted over Online network */
  hiddenPowerCardCount?: number;
  halfBuildActive: boolean;
  bankrupt: boolean;
}

export type GamePhase =
  | 'WAITING_ROLL'
  | 'LANDED_DECISION'
  | 'AUCTION'
  | 'BLIND_AUCTION'
  | 'CARD_REVEAL'
  | 'DEBT_RESOLUTION'
  | 'TURN_END'
  | 'GAME_OVER';

export interface AuctionState {
  tileId: number;
  currentBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  currentBidderIndex: number;
}

export interface BlindAuctionState {
  tileId: number;
  eligibleBidderIds: string[];
  /** bid amount (>= 10), or 0 for pass, or null if not yet submitted (redacted to -1 for opponents while open) */
  bids: Record<string, number | null>;
  endsAt: number;
  revealed: boolean;
  winnerId: string | null;
  winningBid: number;
}

export interface DebtState {
  debtorId: string;
  creditorId: string | null; // null = bank (or all other players when reason === 'PAY_EACH')
  amount: number;
  reason: 'RENT' | 'TAX' | 'CARD' | 'JAIL_FINE' | 'PAY_EACH';
  perPlayerAmount?: number;
  /** Where to transition once debt is paid */
  nextPhase: 'TURN_END' | 'WAITING_ROLL';
}

export interface PendingCardState {
  card: CardDefinition;
  playerId: string;
}

export interface TradeOffer {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  requestCash: number;
  offerTileIds: number[];
  requestTileIds: number[];
  offerJailCards: number;
  requestJailCards: number;
}

export type LogKey =
  | 'GAME_STARTED'
  | 'ROLLED_DICE'
  | 'ROLLED_DOUBLES_EXTRA'
  | 'THREE_DOUBLES_JAIL'
  | 'PASSED_GO'
  | 'BOUGHT_PROPERTY'
  | 'STARTED_AUCTION'
  | 'AUCTION_BID'
  | 'AUCTION_PASS'
  | 'AUCTION_WON'
  | 'AUCTION_NO_WINNER'
  | 'PAID_RENT'
  | 'PAID_TAX'
  | 'FREE_PARKING_JACKPOT'
  | 'DREW_CARD'
  | 'WENT_TO_JAIL'
  | 'RELEASED_JAIL_DOUBLES'
  | 'RELEASED_JAIL_FINE'
  | 'RELEASED_JAIL_CARD'
  | 'STAYED_IN_JAIL'
  | 'BUILT_HOUSE'
  | 'BUILT_HOTEL'
  | 'SOLD_HOUSE'
  | 'SOLD_HOTEL'
  | 'MORTGAGED'
  | 'UNMORTGAGED'
  | 'TRADE_PROPOSED'
  | 'TRADE_ACCEPTED'
  | 'TRADE_REJECTED'
  | 'DEBT_ENTERED'
  | 'DEBT_PAID'
  | 'BANKRUPT_TO_PLAYER'
  | 'BANKRUPT_TO_BANK'
  | 'GAME_WON'
  | 'POWER_CARD_GAINED'
  | 'POWER_RENT_SHIELD'
  | 'POWER_FREEZE_TILE'
  | 'POWER_SWAP_POSITION'
  | 'POWER_HALF_BUILD'
  | 'POWER_WEALTH_TAX'
  | 'MARKET_EVENT_STARTED'
  | 'BLIND_AUCTION_STARTED';

export interface LogEntry {
  id: string;
  timestamp: number;
  key: LogKey;
  params?: Record<string, string | number>;
}

export interface GameRules {
  startingCash: number;
  mapTheme: MapThemeId;
  freeParkingJackpot: boolean;
  enablePowerCards: boolean;
  enableMarketEvents: boolean;
  enableBlindAuction: boolean;
}

export interface LastMoveInfo {
  playerId: string;
  from: number;
  to: number;
  steps: number;
  direction: 1 | -1;
  timestamp: number;
}

export interface GameState {
  id: string;
  rules: GameRules;
  players: Player[];
  properties: Record<number, PropertyState>;
  currentPlayerIndex: number;
  phase: GamePhase;
  turnNumber: number;
  roundNumber: number;
  dice: [number, number] | null;
  doublesCount: number;
  canRollAgain: boolean;
  bankHouses: number;
  bankHotels: number;
  freeParkingPot: number;
  activeMarketEvent: ActiveMarketEvent | null;
  chanceDeck: string[];
  communityChestDeck: string[];
  pendingCard: PendingCardState | null;
  pendingRentOverride: { multiplier: number; type: 'RAILROAD' | 'UTILITY' } | null;
  auction: AuctionState | null;
  blindAuction: BlindAuctionState | null;
  debt: DebtState | null;
  pendingTrade: TradeOffer | null;
  winnerId: string | null;
  lastMove: LastMoveInfo | null;
  logs: LogEntry[];
}

export type GameAction =
  | { type: 'ROLL_DICE'; playerId: string }
  | { type: 'PAY_JAIL_FINE'; playerId: string }
  | { type: 'USE_JAIL_CARD'; playerId: string }
  | { type: 'BUY_PROPERTY'; playerId: string }
  | { type: 'START_AUCTION'; playerId: string }
  | { type: 'PLACE_BID'; playerId: string; amount: number }
  | { type: 'PASS_AUCTION'; playerId: string }
  | { type: 'SUBMIT_BLIND_BID'; playerId: string; amount: number }
  | { type: 'RESOLVE_BLIND_AUCTION'; playerId: string }
  | {
      type: 'USE_POWER_CARD';
      playerId: string;
      cardId: string;
      targetTileId?: number;
      targetPlayerId?: string;
    }
  | { type: 'ACKNOWLEDGE_CARD'; playerId: string }
  | { type: 'BUILD_HOUSE'; playerId: string; tileId: number }
  | { type: 'SELL_HOUSE'; playerId: string; tileId: number }
  | { type: 'MORTGAGE_PROPERTY'; playerId: string; tileId: number }
  | { type: 'UNMORTGAGE_PROPERTY'; playerId: string; tileId: number }
  | {
      type: 'PROPOSE_TRADE';
      playerId: string;
      toPlayerId: string;
      offerCash: number;
      requestCash: number;
      offerTileIds: number[];
      requestTileIds: number[];
      offerJailCards: number;
      requestJailCards: number;
    }
  | { type: 'RESPOND_TRADE'; playerId: string; accept: boolean }
  | { type: 'CANCEL_TRADE'; playerId: string }
  | { type: 'RESOLVE_DEBT'; playerId: string }
  | { type: 'DECLARE_BANKRUPTCY'; playerId: string }
  | { type: 'END_TURN'; playerId: string };

export interface ActionResult {
  ok: boolean;
  state: GameState;
  error?: string;
}

export interface RoomPlayerInfo {
  id: string;
  name: string;
  token: TokenId;
  color: string;
  isBot: boolean;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderColor: string;
  text: string;
  timestamp: number;
}

export interface RoomState {
  code: string;
  hostId: string;
  status: 'WAITING' | 'PLAYING';
  rules: GameRules;
  players: RoomPlayerInfo[];
  game: GameState | null;
  chat: ChatMessage[];
}
