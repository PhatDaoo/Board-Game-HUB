import { getTileDisplayName } from '@shared/mapThemes';
import { MARKET_EVENTS_META } from '@shared/powerCards';
import { Locale, LogEntry, MapThemeId, MarketEventKind, TokenId } from '@shared/types';

export const TOKEN_LABELS: Record<TokenId, { vi: string; en: string }> = {
  tophat: { vi: 'Mũ Chóp Cao', en: 'Top Hat' },
  car: { vi: 'Xe Đua', en: 'Race Car' },
  ship: { vi: 'Chiến Hạm', en: 'Battleship' },
  dog: { vi: 'Chó Scottie', en: 'Scottie Dog' },
  boot: { vi: 'Ủng Cổ Điển', en: 'Classic Boot' },
  thimble: { vi: 'Đê Khâu', en: 'Thimble' },
};

const vi = {
  appTitle: 'Cờ Tỷ Phú Cổ Điển',
  appSubtitle: 'Bàn cờ 40 ô chuẩn Quốc tế • Online Phòng Riêng & Bot AI',
  modeOffline: 'Chơi Ngay (Offline)',
  modeOfflineDesc: 'Đấu với Bot AI thông minh hoặc chơi nhiều người trên cùng 1 máy.',
  modeOnline: 'Chơi Online (Phòng)',
  modeOnlineDesc: 'Tạo phòng nhận mã 6 ký tự mời bạn bè & thêm Bot AI.',
  yourName: 'Tên của bạn',
  chooseToken: 'Chọn quân cờ',
  playerCount: 'Tổng số người chơi',
  humanCount: 'Số người chơi thật',
  botCount: 'Số Bot AI',
  startingCash: 'Tiền khởi đầu',
  freeParkingRule: 'Quỹ thưởng Đỗ Xe Miễn Phí',
  freeParkingDesc: 'Tiền thuế và tiền phạt gom vào giữa bàn; ai dừng đúng ô Đỗ Xe Miễn Phí sẽ hốt trọn quỹ.',
  mapThemeLabel: 'Chủ Đề Bản Đồ (40 Ô)',
  mapClassic: 'Quốc Tế Cổ Điển',
  mapClassicDesc: 'Tên đường phố Monopoly kinh điển (Boardwalk, Park Place, Reading RR...).',
  mapVietnam: 'Bản Đồ Việt Nam',
  mapVietnamDesc: '40 địa danh Việt Nam từ Bắc chí Nam (Phố Cổ HN, Hạ Long, Hội An, Phú Quốc, Landmark 81...).',
  expansionSectionTitle: 'Luật Nâng Cấp Mở Rộng (Tùy Chọn)',
  expansionSectionHint: 'Tắt tất cả để chơi 100% chuẩn Monopoly cổ điển. Bật từng mục bạn muốn trải nghiệm:',
  classicModeTag: 'Chuẩn Cổ Điển',
  expansionTag: 'Mở Rộng',
  powerCardsTitle: 'Thẻ Kỹ Năng Bí Mật',
  powerCardsDesc: 'Mỗi người khởi đầu với 1 thẻ mật (nhận thêm khi qua BẮT ĐẦU, tối đa 3): Miễn thuê, Đóng băng ô đất, Hoán đổi vị trí, Giảm 50% xây nhà, Thuế siêu giàu.',
  marketEventsTitle: 'Sự Kiện Thị Trường (Mỗi 5 Vòng)',
  marketEventsDesc: 'Cứ mỗi 5 vòng nổ ra 1 sự kiện toàn bàn cờ trong 1 vòng: Bùng nổ du lịch (thuê ×1.5), Suy thoái (-50% thuê), Sốt xây dựng (-30% xây nhà), Ngày miễn thuế.',
  blindAuctionTitle: 'Đấu Giá Kín 10 Giây',
  blindAuctionDesc: 'Thay đấu giá lần lượt bằng đấu giá bí mật đồng loạt trong 10 giây — ai đặt cao nhất lật bài thắng ngay.',
  rulesGuideBtn: 'Luật & Hướng Dẫn',
  rulesGuideTitle: 'Luật Chơi & Các Chế Độ Mở Rộng',
  rulesClassicSummary: 'Tung 2 viên xúc xắc (cầm trực tiếp và vẩy trên bàn cờ 3D) để di chuyển qua 40 ô. Mua đất trống hoặc đưa ra đấu giá, gom đủ bộ màu để xây Nhà/Khách sạn (xây đều nhau), thu tiền thuê, thế chấp hoặc giao dịch. Người duy nhất không phá sản là Tỷ Phú chiến thắng!',
  rulesStatusOn: 'ĐANG BẬT',
  rulesStatusOff: 'ĐANG TẮT',
  powerCardsTray: 'Thẻ Kỹ Năng Bí Mật',
  useCard: 'Dùng',
  passiveCard: 'Tự động',
  halfBuildActiveBadge: 'Giảm 50% lần xây tới',
  frozenBadge: 'ĐÓNG BĂNG',
  selectTargetTile: 'Chọn 1 ô đất đối thủ để Đóng Băng (2 vòng)',
  selectTargetPlayer: 'Chọn người chơi để Hoán Đổi Vị Trí',
  noValidTargets: 'Hiện chưa có mục tiêu hợp lệ.',
  blindAuctionTitleModal: 'Đấu Giá Kín (10 Giây)',
  blindAuctionSubtitle: 'Mức giá của bạn được giữ bí mật cho đến khi tất cả chốt giá hoặc hết giờ!',
  lockBid: 'Chốt Giá Bí Mật',
  bidLockedWaiting: 'Bạn đã chốt giá! Đang chờ người chơi khác...',
  bidSubmittedStatus: 'Đã chốt',
  bidWaitingStatus: 'Đang nghĩ...',
  emotesLabel: 'Biểu cảm nhanh',
  roundLabel: 'Vòng',
  startOfflineGame: 'Bắt Đầu Ván Đấu',
  createRoom: 'Tạo Phòng Online',
  joinRoom: 'Vào Phòng Bằng Mã',
  roomCodePlaceholder: 'Nhập mã 6 ký tự (VD: MONO7K)',
  joinNow: 'Vào Phòng',
  serverOfflineHint: 'Đang kết nối máy chủ Online... (Chế độ Offline luôn sẵn sàng)',
  serverConnected: 'Máy chủ Online sẵn sàng',
  waitingRoomTitle: 'Phòng Chờ Online',
  roomCodeLabel: 'Mã Phòng',
  copyCode: 'Sao chép mã',
  copied: 'Đã chép!',
  playersInRoom: 'Người chơi trong phòng',
  hostBadge: 'Chủ phòng',
  botBadge: 'Bot AI',
  readyBadge: 'Sẵn sàng',
  notReadyBadge: 'Chưa sẵn sàng',
  offlineBadge: 'Mất kết nối',
  addBot: '+ Thêm Bot AI',
  removeBot: 'Xóa',
  toggleReady: 'Sẵn Sàng',
  cancelReady: 'Hủy Sẵn Sàng',
  startMatch: 'Bắt Đầu Trận Đấu',
  leaveRoom: 'Rời Phòng',
  needTwoPlayers: 'Cần tối thiểu 2 người chơi (hoặc thêm Bot AI)',
  waitAllReady: 'Chờ tất cả người chơi bấm Sẵn Sàng',
  turnLabel: 'Lượt',
  currentTurn: 'Đến lượt',
  yourTurn: 'Lượt của bạn!',
  rollDice: 'Tung Xúc Xắc',
  rollAgain: 'Tung Tiếp (Vừa ra Đôi!)',
  endTurn: 'Kết Thúc Lượt',
  buyProperty: 'Mua Đất',
  startAuction: 'Đưa Ra Đấu Giá',
  payJailFine: 'Nộp Phạt $50 Ra Tù',
  useJailCard: 'Dùng Thẻ Miễn Tù',
  tryRollDoubles: 'Tung Xúc Xắc Tìm Đôi',
  inJailStatus: 'Đang ở Tù',
  proposeTrade: 'Giao Dịch',
  declareBankruptcy: 'Tuyên Bố Phá Sản',
  resolveDebt: 'Thanh Toán Nợ',
  debtBanner: 'Cần gom thêm tiền để thanh toán khoản nợ',
  debtInstruction: 'Hãy bấm vào các ô đất của bạn để Bán nhà hoặc Thế chấp, hoặc Giao dịch để đủ tiền trả nợ.',
  bankSupply: 'Ngân hàng',
  housesLeft: 'Nhà',
  hotelsLeft: 'Khách sạn',
  freeParkingPot: 'Quỹ Đỗ Xe',
  netWorth: 'Tổng TS',
  propertiesOwned: 'BĐS',
  jailCards: 'Thẻ Tù',
  bankruptLabel: 'Phá sản',
  tabLog: 'Nhật ký',
  tabChat: 'Trò chuyện',
  chatPlaceholder: 'Nhập tin nhắn...',
  send: 'Gửi',
  clickTileHint: 'Bấm vào bất kỳ ô đất nào trên bàn cờ để xem Sổ đỏ, Xây nhà hoặc Thế chấp.',
  deedRent: 'Tiền thuê cơ bản',
  deedFullSet: 'Đủ bộ màu (chưa xây)',
  deed1House: '1 Nhà',
  deed2Houses: '2 Nhà',
  deed3Houses: '3 Nhà',
  deed4Houses: '4 Nhà',
  deedHotel: 'Khách sạn',
  deedHouseCost: 'Giá xây 1 nhà',
  deedMortgageValue: 'Giá trị thế chấp',
  deedUnmortgageCost: 'Chi phí chuộc lại (+10%)',
  deedOwner: 'Chủ sở hữu',
  deedUnowned: 'Chưa có chủ (Ngân hàng)',
  deedMortgagedTag: 'ĐANG THẾ CHẤP',
  railroadRentDesc: '1 Ga: $25 • 2 Ga: $50 • 3 Ga: $100 • 4 Ga: $200',
  utilityRentDesc: '1 Công ty: 4× xúc xắc • 2 Công ty: 10× xúc xắc',
  buildHouse: 'Xây Nhà',
  buildHotel: 'Xây Khách Sạn',
  sellHouse: 'Bán Nhà',
  sellHotel: 'Bán Khách Sạn',
  mortgage: 'Thế Chấp',
  unmortgage: 'Chuộc Lại',
  close: 'Đóng',
  auctionTitle: 'Đấu Giá Công Khai',
  currentHighestBid: 'Giá cao nhất hiện tại',
  leadingBidder: 'Đang dẫn đầu',
  noBidsYet: 'Chưa có ai đặt giá',
  currentBidderTurn: 'Lượt ra giá của',
  bidButton: 'Đặt',
  passAuction: 'Bỏ Qua',
  tradeTitle: 'Đề Nghị Giao Dịch',
  incomingTradeTitle: 'Lời Mời Giao Dịch',
  selectPartner: 'Chọn đối tác giao dịch',
  youOffer: 'Bạn đưa ra',
  youRequest: 'Bạn muốn nhận',
  cashAmount: 'Tiền mặt ($)',
  jailCardsCount: 'Thẻ Ra Tù',
  selectProperties: 'Chọn bất động sản (không có nhà)',
  sendOffer: 'Gửi Đề Nghị',
  acceptTrade: 'Chấp Nhận',
  rejectTrade: 'Từ Chối',
  cancelTrade: 'Hủy Đề Nghị',
  waitingTradeReply: 'Đang chờ đối tác phản hồi...',
  chanceCard: 'THẺ CƠ HỘI',
  chestCard: 'THẺ KHÍ VẬN',
  confirmCard: 'Xác Nhận & Thực Hiện',
  gameOverTitle: 'Trận Đấu Kết Thúc!',
  winnerBanner: 'Tỷ Phú Chiến Thắng',
  backToLobby: 'Về Sảnh Chính',
  playAgain: 'Chơi Lại',
  soundOn: 'Âm thanh: Bật',
  soundOff: 'Âm thanh: Tắt',
  exitGame: 'Thoát',
  camRotateLeft: 'Xoay trái 90°',
  camRotateRight: 'Xoay phải 90°',
  camReset: 'Góc chuẩn',
  camFollowOn: 'Bám quân: Bật',
  camFollowOff: 'Bám quân: Tắt',
  camDragHint: 'Kéo chuột để xoay bàn cờ 3D',
  swipeToThrow: 'Vuốt xúc xắc để ném!',
  passAndPlayBanner: 'Chế độ Pass & Play: Đang điều khiển',
  errorRoomNotFound: 'Không tìm thấy phòng với mã này.',
  errorRoomFull: 'Phòng đã đầy (tối đa 6 người).',
  errorGameStarted: 'Phòng này đã bắt đầu ván đấu.',
  errorGeneric: 'Thao tác không hợp lệ.',
};

const en: typeof vi = {
  appTitle: 'Classic Web Monopoly',
  appSubtitle: 'Classic 40-Tile International Board • Online Rooms & Bot AI',
  modeOffline: 'Play Offline',
  modeOfflineDesc: 'Play instantly vs smart Bot AI or Pass & Play on one screen.',
  modeOnline: 'Play Online',
  modeOnlineDesc: 'Create a private 6-char room for friends and add Bot AI.',
  yourName: 'Your Name',
  chooseToken: 'Choose Token',
  playerCount: 'Total Players',
  humanCount: 'Human Players',
  botCount: 'Bot AI Players',
  startingCash: 'Starting Cash',
  freeParkingRule: 'Free Parking Jackpot',
  freeParkingDesc: 'Taxes & fines pool in the center; landing on Free Parking awards the entire pot.',
  mapThemeLabel: 'Board Map Theme (40 Tiles)',
  mapClassic: 'Classic International',
  mapClassicDesc: 'Iconic classic Monopoly streets (Boardwalk, Park Place, Reading RR...).',
  mapVietnam: 'Vietnam Tour',
  mapVietnamDesc: '40 iconic Vietnamese landmarks from North to South (Hanoi Old Quarter, Ha Long, Hoi An, Phu Quoc, Landmark 81...).',
  expansionSectionTitle: 'Optional Expansion Rules',
  expansionSectionHint: 'Leave all off for 100% classic Monopoly. Toggle any upgrades you want to include:',
  classicModeTag: 'Classic',
  expansionTag: 'Expansion',
  powerCardsTitle: 'Secret Power Cards',
  powerCardsDesc: 'Start with 1 secret card (gain +1 passing GO, max 3): Rent Shield, Freeze Property, Position Swap, 50% Build Voucher, Wealth Siphon.',
  marketEventsTitle: 'Market Events (Every 5 Rounds)',
  marketEventsDesc: 'Every 5 rounds triggers a 1-round global event: Tourism Boom (1.5× rent), Recession (-50% rent), Construction Boom (-30% build), or Tax Holiday.',
  blindAuctionTitle: '10s Blind Auction',
  blindAuctionDesc: 'Replaces turn-by-turn bidding with a simultaneous 10-second sealed-bid auction — highest secret bid wins.',
  rulesGuideBtn: 'Rules & Guide',
  rulesGuideTitle: 'Game Rules & Expansion Guide',
  rulesClassicSummary: 'Grab & flick the floating 3D dice to move across 40 tiles. Buy unowned properties or auction them, complete color sets to build Houses/Hotels evenly, collect rent, mortgage, and trade. Last player standing wins!',
  rulesStatusOn: 'ENABLED',
  rulesStatusOff: 'OFF',
  powerCardsTray: 'Secret Power Cards',
  useCard: 'Use',
  passiveCard: 'Auto',
  halfBuildActiveBadge: '50% Off Next Build',
  frozenBadge: 'FROZEN',
  selectTargetTile: 'Select an opponent property to Freeze (2 rounds)',
  selectTargetPlayer: 'Select a player to Swap Positions with',
  noValidTargets: 'No valid targets available right now.',
  blindAuctionTitleModal: 'Blind Auction (10s)',
  blindAuctionSubtitle: 'Your bid stays secret until everyone locks in or the timer runs out!',
  lockBid: 'Lock Secret Bid',
  bidLockedWaiting: 'Bid locked! Waiting for other players...',
  bidSubmittedStatus: 'Locked',
  bidWaitingStatus: 'Thinking...',
  emotesLabel: 'Quick Emotes',
  roundLabel: 'Round',
  startOfflineGame: 'Start Match',
  createRoom: 'Create Online Room',
  joinRoom: 'Join by Room Code',
  roomCodePlaceholder: 'Enter 6-char code (e.g. MONO7K)',
  joinNow: 'Join Room',
  serverOfflineHint: 'Connecting to Online server... (Offline mode is always ready)',
  serverConnected: 'Online server connected',
  waitingRoomTitle: 'Online Waiting Room',
  roomCodeLabel: 'Room Code',
  copyCode: 'Copy Code',
  copied: 'Copied!',
  playersInRoom: 'Players in Room',
  hostBadge: 'Host',
  botBadge: 'Bot AI',
  readyBadge: 'Ready',
  notReadyBadge: 'Not Ready',
  offlineBadge: 'Offline',
  addBot: '+ Add Bot AI',
  removeBot: 'Remove',
  toggleReady: 'Ready Up',
  cancelReady: 'Unready',
  startMatch: 'Start Game',
  leaveRoom: 'Leave Room',
  needTwoPlayers: 'Need at least 2 players (or add a Bot AI)',
  waitAllReady: 'Waiting for all players to be ready',
  turnLabel: 'Turn',
  currentTurn: 'Current Turn',
  yourTurn: 'Your Turn!',
  rollDice: 'Roll Dice',
  rollAgain: 'Roll Again (Doubles!)',
  endTurn: 'End Turn',
  buyProperty: 'Buy Property',
  startAuction: 'Auction',
  payJailFine: 'Pay $50 Fine',
  useJailCard: 'Use Jail Free Card',
  tryRollDoubles: 'Roll for Doubles',
  inJailStatus: 'In Jail',
  proposeTrade: 'Trade',
  declareBankruptcy: 'Declare Bankruptcy',
  resolveDebt: 'Pay Debt',
  debtBanner: 'Raise funds to settle your debt',
  debtInstruction: 'Click your properties on the board to Sell Houses or Mortgage, or Trade to cover the debt.',
  bankSupply: 'Bank Supply',
  housesLeft: 'Houses',
  hotelsLeft: 'Hotels',
  freeParkingPot: 'Free Parking',
  netWorth: 'Net Worth',
  propertiesOwned: 'Props',
  jailCards: 'Jail Cards',
  bankruptLabel: 'Bankrupt',
  tabLog: 'Activity Log',
  tabChat: 'Room Chat',
  chatPlaceholder: 'Type a message...',
  send: 'Send',
  clickTileHint: 'Click any property on the board to inspect its Title Deed, Build, or Mortgage.',
  deedRent: 'Base Rent',
  deedFullSet: 'Full Color Set',
  deed1House: '1 House',
  deed2Houses: '2 Houses',
  deed3Houses: '3 Houses',
  deed4Houses: '4 Houses',
  deedHotel: 'Hotel',
  deedHouseCost: 'House Cost',
  deedMortgageValue: 'Mortgage Value',
  deedUnmortgageCost: 'Unmortgage (+10%)',
  deedOwner: 'Owner',
  deedUnowned: 'Unowned (Bank)',
  deedMortgagedTag: 'MORTGAGED',
  railroadRentDesc: '1 RR: $25 • 2 RRs: $50 • 3 RRs: $100 • 4 RRs: $200',
  utilityRentDesc: '1 Utility: 4× dice • 2 Utilities: 10× dice',
  buildHouse: 'Build House',
  buildHotel: 'Build Hotel',
  sellHouse: 'Sell House',
  sellHotel: 'Sell Hotel',
  mortgage: 'Mortgage',
  unmortgage: 'Unmortgage',
  close: 'Close',
  auctionTitle: 'Public Auction',
  currentHighestBid: 'Current Highest Bid',
  leadingBidder: 'Leading Bidder',
  noBidsYet: 'No bids placed yet',
  currentBidderTurn: 'Bidding Turn',
  bidButton: 'Bid',
  passAuction: 'Pass',
  tradeTitle: 'Propose Trade',
  incomingTradeTitle: 'Incoming Trade Offer',
  selectPartner: 'Select Trade Partner',
  youOffer: 'You Offer',
  youRequest: 'You Request',
  cashAmount: 'Cash ($)',
  jailCardsCount: 'Jail Free Cards',
  selectProperties: 'Select Unimproved Properties',
  sendOffer: 'Send Offer',
  acceptTrade: 'Accept Trade',
  rejectTrade: 'Reject',
  cancelTrade: 'Cancel Offer',
  waitingTradeReply: 'Waiting for partner response...',
  chanceCard: 'CHANCE',
  chestCard: 'COMMUNITY CHEST',
  confirmCard: 'Acknowledge & Resolve',
  gameOverTitle: 'Game Over!',
  winnerBanner: 'Monopoly Champion',
  backToLobby: 'Back to Lobby',
  playAgain: 'Play Again',
  soundOn: 'Sound: On',
  soundOff: 'Sound: Off',
  exitGame: 'Exit',
  camRotateLeft: 'Rotate Left 90°',
  camRotateRight: 'Rotate Right 90°',
  camReset: 'Reset View',
  camFollowOn: 'Follow Cam: On',
  camFollowOff: 'Follow Cam: Off',
  camDragHint: 'Drag board to orbit 3D view',
  swipeToThrow: 'Swipe dice to throw!',
  passAndPlayBanner: 'Pass & Play: Controlling',
  errorRoomNotFound: 'Room code not found.',
  errorRoomFull: 'Room is full (max 6 players).',
  errorGameStarted: 'This room has already started.',
  errorGeneric: 'Invalid action.',
};

export type TranslationKey = keyof typeof vi;
export const TRANSLATIONS: Record<Locale, typeof vi> = { vi, en };

export function formatLogEntry(
  entry: LogEntry,
  locale: Locale,
  mapTheme: MapThemeId = 'classic',
): string {
  const p = entry.params ?? {};
  const tileName =
    typeof p.tileId === 'number' ? getTileDisplayName(p.tileId, mapTheme, locale) : '';
  const eventName =
    typeof p.event === 'string' && p.event in MARKET_EVENTS_META
      ? MARKET_EVENTS_META[p.event as MarketEventKind].name[locale]
      : '';
  const deckName =
    p.deck === 'CHANCE'
      ? locale === 'vi'
        ? 'Cơ Hội'
        : 'Chance'
      : locale === 'vi'
        ? 'Khí Vận'
        : 'Community Chest';

  if (locale === 'vi') {
    switch (entry.key) {
      case 'GAME_STARTED':
        return `Ván đấu bắt đầu với ${p.count} người chơi!`;
      case 'ROLLED_DICE':
        return `${p.player} tung được ${p.d1} + ${p.d2} (${p.total}).`;
      case 'ROLLED_DOUBLES_EXTRA':
        return `${p.player} tung được Đôi — được thêm 1 lượt tung!`;
      case 'THREE_DOUBLES_JAIL':
        return `${p.player} tung 3 lần Đôi liên tiếp — phải vào Tù!`;
      case 'PASSED_GO':
        return `${p.player} đi qua BẮT ĐẦU và nhận $${p.amount}.`;
      case 'BOUGHT_PROPERTY':
        return `${p.player} đã mua ${tileName} với giá $${p.amount}.`;
      case 'STARTED_AUCTION':
        return `Mở đấu giá công khai cho ${tileName}!`;
      case 'AUCTION_BID':
        return `${p.player} trả giá $${p.amount} cho ${tileName}.`;
      case 'AUCTION_PASS':
        return `${p.player} bỏ qua đấu giá ${tileName}.`;
      case 'AUCTION_WON':
        return `${p.player} thắng đấu giá ${tileName} với giá $${p.amount}!`;
      case 'AUCTION_NO_WINNER':
        return `Không ai mua ${tileName} trong phiên đấu giá.`;
      case 'PAID_RENT':
        return `${p.player} trả $${p.amount} tiền thuê ${tileName} cho ${p.owner}.`;
      case 'PAID_TAX':
        return `${p.player} nộp $${p.amount} tại ${tileName}.`;
      case 'FREE_PARKING_JACKPOT':
        return `${p.player} trúng quỹ Đỗ Xe Miễn Phí $${p.amount}!`;
      case 'DREW_CARD':
        return `${p.player} rút 1 thẻ ${deckName}.`;
      case 'WENT_TO_JAIL':
        return `${p.player} bị đưa vào Nhà Tù!`;
      case 'RELEASED_JAIL_DOUBLES':
        return `${p.player} tung được Đôi và được ra Tù!`;
      case 'RELEASED_JAIL_FINE':
        return `${p.player} nộp phạt $${p.amount} để ra Tù.`;
      case 'RELEASED_JAIL_CARD':
        return `${p.player} dùng Thẻ Miễn Tù để ra Tù.`;
      case 'STAYED_IN_JAIL':
        return `${p.player} chưa tung được Đôi (lượt ${p.turns}/3 trong Tù).`;
      case 'BUILT_HOUSE':
        return `${p.player} xây nhà cấp ${p.houses} tại ${tileName}.`;
      case 'BUILT_HOTEL':
        return `${p.player} xây Khách Sạn tại ${tileName}!`;
      case 'SOLD_HOUSE':
        return `${p.player} bán 1 nhà tại ${tileName} (+$${p.amount}).`;
      case 'SOLD_HOTEL':
        return `${p.player} bán Khách Sạn tại ${tileName} (+$${p.amount}).`;
      case 'MORTGAGED':
        return `${p.player} thế chấp ${tileName} nhận $${p.amount}.`;
      case 'UNMORTGAGED':
        return `${p.player} chuộc lại ${tileName} với giá $${p.amount}.`;
      case 'TRADE_PROPOSED':
        return `${p.from} gửi lời mời giao dịch tới ${p.to}.`;
      case 'TRADE_ACCEPTED':
        return `${p.to} đã chấp nhận giao dịch với ${p.from}!`;
      case 'TRADE_REJECTED':
        return `${p.to} từ chối lời mời giao dịch từ ${p.from}.`;
      case 'DEBT_ENTERED':
        return `${p.player} chưa đủ tiền mặt để trả $${p.amount} — cần xoay vốn!`;
      case 'DEBT_PAID':
        return `${p.player} đã thanh toán xong khoản nợ $${p.amount}.`;
      case 'BANKRUPT_TO_PLAYER':
        return `${p.player} phá sản! Toàn bộ tài sản thuộc về ${p.creditor}.`;
      case 'BANKRUPT_TO_BANK':
        return `${p.player} phá sản! Tài sản trả về Ngân hàng.`;
      case 'GAME_WON':
        return `${p.player} trở thành Tỷ Phú chiến thắng cuối cùng!`;
      case 'POWER_CARD_GAINED':
        return `${p.player} nhận thêm 1 Thẻ Kỹ Năng Bí Mật!`;
      case 'POWER_RENT_SHIELD':
        return `${p.player} kích hoạt Lá Chắn Miễn Thuê tại ${tileName} (tiết kiệm $${p.amount})!`;
      case 'POWER_FREEZE_TILE':
        return `${p.player} đã Đóng Băng ${tileName} trong 2 vòng!`;
      case 'POWER_SWAP_POSITION':
        return `${p.player} hoán đổi vị trí với ${p.target}!`;
      case 'POWER_HALF_BUILD':
        return `${p.player} kích hoạt Trợ Giá Xây Dựng 50%!`;
      case 'POWER_WEALTH_TAX':
        return `${p.player} dùng Thuế Siêu Giàu thu $${p.amount} từ ${p.target}!`;
      case 'MARKET_EVENT_STARTED':
        return `Sự Kiện Thị Trường mới: ${eventName}!`;
      case 'BLIND_AUCTION_STARTED':
        return `Mở Đấu Giá Kín 10 giây cho ${tileName}!`;
    }
  } else {
    switch (entry.key) {
      case 'GAME_STARTED':
        return `Match started with ${p.count} players!`;
      case 'ROLLED_DICE':
        return `${p.player} rolled ${p.d1} + ${p.d2} (${p.total}).`;
      case 'ROLLED_DOUBLES_EXTRA':
        return `${p.player} rolled Doubles — extra roll granted!`;
      case 'THREE_DOUBLES_JAIL':
        return `${p.player} rolled 3 consecutive Doubles — sent to Jail!`;
      case 'PASSED_GO':
        return `${p.player} passed GO and collected $${p.amount}.`;
      case 'BOUGHT_PROPERTY':
        return `${p.player} bought ${tileName} for $${p.amount}.`;
      case 'STARTED_AUCTION':
        return `Public auction started for ${tileName}!`;
      case 'AUCTION_BID':
        return `${p.player} bid $${p.amount} on ${tileName}.`;
      case 'AUCTION_PASS':
        return `${p.player} passed on ${tileName}.`;
      case 'AUCTION_WON':
        return `${p.player} won ${tileName} at auction for $${p.amount}!`;
      case 'AUCTION_NO_WINNER':
        return `No one bought ${tileName} in the auction.`;
      case 'PAID_RENT':
        return `${p.player} paid $${p.amount} rent on ${tileName} to ${p.owner}.`;
      case 'PAID_TAX':
        return `${p.player} paid $${p.amount} at ${tileName}.`;
      case 'FREE_PARKING_JACKPOT':
        return `${p.player} collected the $${p.amount} Free Parking jackpot!`;
      case 'DREW_CARD':
        return `${p.player} drew a ${deckName} card.`;
      case 'WENT_TO_JAIL':
        return `${p.player} was sent to Jail!`;
      case 'RELEASED_JAIL_DOUBLES':
        return `${p.player} rolled Doubles and escaped Jail!`;
      case 'RELEASED_JAIL_FINE':
        return `${p.player} paid $${p.amount} fine to leave Jail.`;
      case 'RELEASED_JAIL_CARD':
        return `${p.player} used a Get Out of Jail Free card.`;
      case 'STAYED_IN_JAIL':
        return `${p.player} stayed in Jail (attempt ${p.turns}/3).`;
      case 'BUILT_HOUSE':
        return `${p.player} built house #${p.houses} on ${tileName}.`;
      case 'BUILT_HOTEL':
        return `${p.player} built a Hotel on ${tileName}!`;
      case 'SOLD_HOUSE':
        return `${p.player} sold a house on ${tileName} (+$${p.amount}).`;
      case 'SOLD_HOTEL':
        return `${p.player} sold a Hotel on ${tileName} (+$${p.amount}).`;
      case 'MORTGAGED':
        return `${p.player} mortgaged ${tileName} for $${p.amount}.`;
      case 'UNMORTGAGED':
        return `${p.player} unmortgaged ${tileName} for $${p.amount}.`;
      case 'TRADE_PROPOSED':
        return `${p.from} sent a trade offer to ${p.to}.`;
      case 'TRADE_ACCEPTED':
        return `${p.to} accepted the trade with ${p.from}!`;
      case 'TRADE_REJECTED':
        return `${p.to} declined the trade from ${p.from}.`;
      case 'DEBT_ENTERED':
        return `${p.player} needs to raise $${p.amount} to cover debt!`;
      case 'DEBT_PAID':
        return `${p.player} settled the $${p.amount} debt.`;
      case 'BANKRUPT_TO_PLAYER':
        return `${p.player} went bankrupt! Assets transferred to ${p.creditor}.`;
      case 'BANKRUPT_TO_BANK':
        return `${p.player} went bankrupt! Assets returned to the Bank.`;
      case 'GAME_WON':
        return `${p.player} is the Monopoly Champion!`;
      case 'POWER_CARD_GAINED':
        return `${p.player} drew a new Secret Power Card!`;
      case 'POWER_RENT_SHIELD':
        return `${p.player} triggered Rent Shield on ${tileName} (saved $${p.amount})!`;
      case 'POWER_FREEZE_TILE':
        return `${p.player} froze ${tileName} for 2 rounds!`;
      case 'POWER_SWAP_POSITION':
        return `${p.player} swapped positions with ${p.target}!`;
      case 'POWER_HALF_BUILD':
        return `${p.player} activated 50% Build Voucher!`;
      case 'POWER_WEALTH_TAX':
        return `${p.player} used Wealth Siphon to take $${p.amount} from ${p.target}!`;
      case 'MARKET_EVENT_STARTED':
        return `New Market Event: ${eventName}!`;
      case 'BLIND_AUCTION_STARTED':
        return `10-second Blind Auction started for ${tileName}!`;
    }
  }
}
