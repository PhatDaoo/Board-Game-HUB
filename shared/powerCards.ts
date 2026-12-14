import { LocalizedText, MarketEventKind, PowerCardKind } from './types';

export interface PowerCardMeta {
  kind: PowerCardKind;
  name: LocalizedText;
  description: LocalizedText;
  needsTarget: 'none' | 'opponent_tile' | 'opponent_player';
  accent: string;
}

export const ALL_POWER_CARD_KINDS: PowerCardKind[] = [
  'RENT_SHIELD',
  'FREEZE_TILE',
  'SWAP_POSITION',
  'HALF_BUILD',
  'WEALTH_TAX',
];

export const POWER_CARDS_META: Record<PowerCardKind, PowerCardMeta> = {
  RENT_SHIELD: {
    kind: 'RENT_SHIELD',
    name: { vi: 'Lá Chắn Miễn Thuê', en: 'Rent Shield' },
    description: {
      vi: 'Tự động kích hoạt để miễn 100% tiền thuê khi bạn giẫm vào đất đối thủ.',
      en: 'Automatically blocks 100% of rent the next time you land on an opponent tile.',
    },
    needsTarget: 'none',
    accent: '#0ea5e9',
  },
  FREEZE_TILE: {
    kind: 'FREEZE_TILE',
    name: { vi: 'Đóng Băng Ô Đất', en: 'Freeze Property' },
    description: {
      vi: 'Đóng băng 1 ô đất đối thủ trong 2 vòng — ô bị đóng băng không thu được tiền thuê.',
      en: 'Freeze any opponent property for 2 rounds — frozen tiles collect $0 rent.',
    },
    needsTarget: 'opponent_tile',
    accent: '#38bdf8',
  },
  SWAP_POSITION: {
    kind: 'SWAP_POSITION',
    name: { vi: 'Hoán Đổi Vị Trí', en: 'Position Swap' },
    description: {
      vi: 'Đổi chỗ ngay lập tức với 1 người chơi bất kỳ trên bàn cờ (không ở Tù).',
      en: 'Instantly swap board positions with any other player (not in Jail).',
    },
    needsTarget: 'opponent_player',
    accent: '#a855f7',
  },
  HALF_BUILD: {
    kind: 'HALF_BUILD',
    name: { vi: 'Trợ Giá Xây Dựng 50%', en: '50% Build Voucher' },
    description: {
      vi: 'Giảm 50% chi phí cho lần xây Nhà hoặc Khách sạn tiếp theo của bạn.',
      en: 'Cuts the cost of your next House or Hotel build by 50%.',
    },
    needsTarget: 'none',
    accent: '#22c55e',
  },
  WEALTH_TAX: {
    kind: 'WEALTH_TAX',
    name: { vi: 'Thuế Siêu Giàu', en: 'Wealth Siphon' },
    description: {
      vi: 'Thu 10% tiền mặt của người giàu nhất bàn cờ (tối đa $200).',
      en: 'Collect 10% of the richest opponent’s cash (up to $200).',
    },
    needsTarget: 'none',
    accent: '#f59e0b',
  },
};

export interface MarketEventMeta {
  kind: MarketEventKind;
  name: LocalizedText;
  description: LocalizedText;
  accent: string;
}

export const ALL_MARKET_EVENTS: MarketEventKind[] = [
  'TOURISM_BOOM',
  'RECESSION',
  'CONSTRUCTION_BOOM',
  'TAX_HOLIDAY',
];

export const MARKET_EVENTS_META: Record<MarketEventKind, MarketEventMeta> = {
  TOURISM_BOOM: {
    kind: 'TOURISM_BOOM',
    name: { vi: 'Bùng Nổ Du Lịch', en: 'Tourism Boom' },
    description: {
      vi: 'Tiền thuê tất cả bất động sản tăng ×1.5 trong vòng này!',
      en: 'All property rents are increased by 1.5× for this round!',
    },
    accent: '#f59e0b',
  },
  RECESSION: {
    kind: 'RECESSION',
    name: { vi: 'Suy Thoái Kinh Tế', en: 'Market Recession' },
    description: {
      vi: 'Tiền thuê đất giảm 50% trên toàn bàn cờ trong vòng này.',
      en: 'All property rents are discounted by 50% across the board this round.',
    },
    accent: '#64748b',
  },
  CONSTRUCTION_BOOM: {
    kind: 'CONSTRUCTION_BOOM',
    name: { vi: 'Sốt Xây Dựng', en: 'Construction Boom' },
    description: {
      vi: 'Chi phí xây Nhà & Khách sạn giảm 30% trong vòng này!',
      en: 'House & Hotel construction costs are 30% off this round!',
    },
    accent: '#22c55e',
  },
  TAX_HOLIDAY: {
    kind: 'TAX_HOLIDAY',
    name: { vi: 'Ngày Miễn Thuế', en: 'Tax Holiday' },
    description: {
      vi: 'Miễn hoàn toàn Thuế Thu Nhập và Thuế Xa Xỉ trong vòng này!',
      en: 'Income Tax and Luxury Tax are $0 for the entire round!',
    },
    accent: '#0ea5e9',
  },
};
