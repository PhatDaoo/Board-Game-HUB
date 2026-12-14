import { CardDefinition } from './types';

export const CHANCE_CARDS: CardDefinition[] = [
  {
    id: 'ch_go',
    deck: 'CHANCE',
    title: { en: 'Advance to GO', vi: 'Tiến thẳng tới BẮT ĐẦU' },
    description: {
      en: 'Advance to GO and collect $200.',
      vi: 'Tiến thẳng tới ô BẮT ĐẦU và nhận $200.',
    },
    effect: { kind: 'ADVANCE_TO', tileId: 0, collectGo: true },
  },
  {
    id: 'ch_illinois',
    deck: 'CHANCE',
    title: { en: 'Advance to Illinois Ave', vi: 'Tiến tới Đại lộ Illinois' },
    description: {
      en: 'Advance to Illinois Avenue. If you pass GO, collect $200.',
      vi: 'Tiến tới Đại lộ Illinois. Nếu đi qua ô BẮT ĐẦU, nhận $200.',
    },
    effect: { kind: 'ADVANCE_TO', tileId: 24, collectGo: true },
  },
  {
    id: 'ch_stcharles',
    deck: 'CHANCE',
    title: { en: 'Advance to St. Charles Place', vi: 'Tiến tới St. Charles' },
    description: {
      en: 'Advance to St. Charles Place. If you pass GO, collect $200.',
      vi: 'Tiến tới Quảng trường St. Charles. Nếu đi qua ô BẮT ĐẦU, nhận $200.',
    },
    effect: { kind: 'ADVANCE_TO', tileId: 11, collectGo: true },
  },
  {
    id: 'ch_utility',
    deck: 'CHANCE',
    title: { en: 'Advance to Nearest Utility', vi: 'Tiến tới Công ty Tiện ích gần nhất' },
    description: {
      en: 'Advance to the nearest Utility. If owned, pay 10× the dice roll.',
      vi: 'Tiến tới Công ty Điện/Nước gần nhất. Nếu đã có chủ, trả 10× tổng xúc xắc.',
    },
    effect: { kind: 'ADVANCE_NEAREST_UTILITY', diceMultiplier: 10 },
  },
  {
    id: 'ch_railroad_1',
    deck: 'CHANCE',
    title: { en: 'Advance to Nearest Railroad', vi: 'Tiến tới Nhà Ga gần nhất' },
    description: {
      en: 'Advance to the nearest Railroad. If owned, pay twice the normal rent.',
      vi: 'Tiến tới Nhà Ga gần nhất. Nếu đã có chủ, trả gấp đôi tiền thuê.',
    },
    effect: { kind: 'ADVANCE_NEAREST_RAILROAD', rentMultiplier: 2 },
  },
  {
    id: 'ch_railroad_2',
    deck: 'CHANCE',
    title: { en: 'Express Train', vi: 'Chuyến Tàu Tốc Hành' },
    description: {
      en: 'Advance to the nearest Railroad. If owned, pay twice the normal rent.',
      vi: 'Tiến tới Nhà Ga gần nhất. Nếu đã có chủ, trả gấp đôi tiền thuê.',
    },
    effect: { kind: 'ADVANCE_NEAREST_RAILROAD', rentMultiplier: 2 },
  },
  {
    id: 'ch_dividend',
    deck: 'CHANCE',
    title: { en: 'Bank Dividend', vi: 'Cổ Tức Ngân Hàng' },
    description: {
      en: 'Bank pays you a dividend of $50.',
      vi: 'Ngân hàng trả cho bạn cổ tức $50.',
    },
    effect: { kind: 'COLLECT', amount: 50 },
  },
  {
    id: 'ch_jail_free',
    deck: 'CHANCE',
    title: { en: 'Get Out of Jail Free', vi: 'Thẻ Ra Tù Miễn Phí' },
    description: {
      en: 'Keep this card until needed or trade it with another player.',
      vi: 'Giữ thẻ này để ra tù miễn phí hoặc dùng để trao đổi với người chơi khác.',
    },
    effect: { kind: 'GET_OUT_OF_JAIL_FREE' },
  },
  {
    id: 'ch_back3',
    deck: 'CHANCE',
    title: { en: 'Go Back 3 Spaces', vi: 'Lùi Lại 3 Ô' },
    description: {
      en: 'Move back 3 spaces from your current position.',
      vi: 'Lùi lại 3 ô so với vị trí hiện tại của bạn.',
    },
    effect: { kind: 'GO_BACK', spaces: 3 },
  },
  {
    id: 'ch_gotojail',
    deck: 'CHANCE',
    title: { en: 'Go To Jail', vi: 'Đi Thẳng Vào Tù' },
    description: {
      en: 'Go directly to Jail. Do not pass GO, do not collect $200.',
      vi: 'Đi thẳng vào Nhà Tù. Không đi qua BẮT ĐẦU, không nhận $200.',
    },
    effect: { kind: 'GO_TO_JAIL' },
  },
  {
    id: 'ch_repairs',
    deck: 'CHANCE',
    title: { en: 'General Property Repairs', vi: 'Sửa Chữa Toàn Bộ Bất Động Sản' },
    description: {
      en: 'Pay $25 for each house and $100 for each hotel you own.',
      vi: 'Trả $25 cho mỗi ngôi nhà và $100 cho mỗi khách sạn bạn sở hữu.',
    },
    effect: { kind: 'REPAIRS', perHouse: 25, perHotel: 100 },
  },
  {
    id: 'ch_speeding',
    deck: 'CHANCE',
    title: { en: 'Speeding Fine', vi: 'Phạt Quá Tốc Độ' },
    description: {
      en: 'Pay a speeding fine of $15.',
      vi: 'Nộp phạt vi phạm tốc độ $15.',
    },
    effect: { kind: 'PAY', amount: 15 },
  },
  {
    id: 'ch_reading',
    deck: 'CHANCE',
    title: { en: 'Trip to Reading Railroad', vi: 'Du Lịch Ga Reading' },
    description: {
      en: 'Take a trip to Reading Railroad. If you pass GO, collect $200.',
      vi: 'Đi tới Ga Reading. Nếu đi qua ô BẮT ĐẦU, nhận $200.',
    },
    effect: { kind: 'ADVANCE_TO', tileId: 5, collectGo: true },
  },
  {
    id: 'ch_boardwalk',
    deck: 'CHANCE',
    title: { en: 'Walk on the Boardwalk', vi: 'Dạo Bước Trên Boardwalk' },
    description: {
      en: 'Advance directly to Boardwalk.',
      vi: 'Tiến thẳng tới Đại lộ Boardwalk.',
    },
    effect: { kind: 'ADVANCE_TO', tileId: 39, collectGo: true },
  },
  {
    id: 'ch_chairman',
    deck: 'CHANCE',
    title: { en: 'Chairman of the Board', vi: 'Chủ Tịch Hội Đồng Quản Trị' },
    description: {
      en: 'You have been elected Chairman. Pay each other player $50.',
      vi: 'Bạn đắc cử Chủ tịch. Tặng mỗi người chơi khác $50.',
    },
    effect: { kind: 'PAY_EACH', amount: 50 },
  },
  {
    id: 'ch_loan',
    deck: 'CHANCE',
    title: { en: 'Building Loan Matures', vi: 'Đáo Hạn Khoản Vay Xây Dựng' },
    description: {
      en: 'Your building loan matures. Collect $150.',
      vi: 'Khoản đầu tư xây dựng đến hạn sinh lời. Nhận $150.',
    },
    effect: { kind: 'COLLECT', amount: 150 },
  },
];

export const COMMUNITY_CHEST_CARDS: CardDefinition[] = [
  {
    id: 'cc_go',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Advance to GO', vi: 'Tiến thẳng tới BẮT ĐẦU' },
    description: {
      en: 'Advance to GO and collect $200.',
      vi: 'Tiến thẳng tới ô BẮT ĐẦU và nhận $200.',
    },
    effect: { kind: 'ADVANCE_TO', tileId: 0, collectGo: true },
  },
  {
    id: 'cc_bank_error',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Bank Error in Your Favor', vi: 'Ngân Hàng Chuyển Nhầm Có Lợi' },
    description: {
      en: 'Bank error in your favor. Collect $200.',
      vi: 'Ngân hàng hạch toán nhầm có lợi cho bạn. Nhận $200.',
    },
    effect: { kind: 'COLLECT', amount: 200 },
  },
  {
    id: 'cc_doctor',
    deck: 'COMMUNITY_CHEST',
    title: { en: "Doctor's Fee", vi: 'Chi Phí Khám Bệnh' },
    description: {
      en: 'Pay doctor fee of $50.',
      vi: 'Thanh toán viện phí $50.',
    },
    effect: { kind: 'PAY', amount: 50 },
  },
  {
    id: 'cc_stock',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Sale of Stock', vi: 'Bán Cổ Phiếu Có Lãi' },
    description: {
      en: 'From sale of stock you get $50.',
      vi: 'Bán cổ phiếu thu về $50.',
    },
    effect: { kind: 'COLLECT', amount: 50 },
  },
  {
    id: 'cc_jail_free',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Get Out of Jail Free', vi: 'Thẻ Ra Tù Miễn Phí' },
    description: {
      en: 'Keep this card until needed or trade it with another player.',
      vi: 'Giữ thẻ này để ra tù miễn phí hoặc dùng để trao đổi với người chơi khác.',
    },
    effect: { kind: 'GET_OUT_OF_JAIL_FREE' },
  },
  {
    id: 'cc_gotojail',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Go To Jail', vi: 'Đi Thẳng Vào Tù' },
    description: {
      en: 'Go directly to Jail. Do not pass GO, do not collect $200.',
      vi: 'Đi thẳng vào Nhà Tù. Không đi qua BẮT ĐẦU, không nhận $200.',
    },
    effect: { kind: 'GO_TO_JAIL' },
  },
  {
    id: 'cc_holiday',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Holiday Fund Matures', vi: 'Quỹ Nghỉ Lễ Đáo Hạn' },
    description: {
      en: 'Holiday fund matures. Collect $100.',
      vi: 'Quỹ tiết kiệm nghỉ lễ đáo hạn. Nhận $100.',
    },
    effect: { kind: 'COLLECT', amount: 100 },
  },
  {
    id: 'cc_tax_refund',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Income Tax Refund', vi: 'Hoàn Thuế Thu Nhập' },
    description: {
      en: 'Income tax refund. Collect $20.',
      vi: 'Bạn được hoàn thuế thu nhập $20.',
    },
    effect: { kind: 'COLLECT', amount: 20 },
  },
  {
    id: 'cc_birthday',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'It Is Your Birthday', vi: 'Chúc Mừng Sinh Nhật' },
    description: {
      en: 'Collect $10 from every other active player.',
      vi: 'Nhận quà sinh nhật $10 từ mỗi người chơi khác.',
    },
    effect: { kind: 'COLLECT_FROM_EACH', amount: 10 },
  },
  {
    id: 'cc_life_ins',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Life Insurance Matures', vi: 'Đáo Hạn Bảo Hiểm' },
    description: {
      en: 'Life insurance matures. Collect $100.',
      vi: 'Hợp đồng bảo hiểm đến hạn chi trả. Nhận $100.',
    },
    effect: { kind: 'COLLECT', amount: 100 },
  },
  {
    id: 'cc_hospital',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Hospital Fees', vi: 'Hóa Đơn Bệnh Viện' },
    description: {
      en: 'Pay hospital fees of $100.',
      vi: 'Thanh toán hóa đơn bệnh viện $100.',
    },
    effect: { kind: 'PAY', amount: 100 },
  },
  {
    id: 'cc_school',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'School Fees', vi: 'Đóng Học Phí' },
    description: {
      en: 'Pay school fees of $50.',
      vi: 'Đóng tiền học phí $50.',
    },
    effect: { kind: 'PAY', amount: 50 },
  },
  {
    id: 'cc_consultancy',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Consultancy Fee', vi: 'Thù Lao Tư Vấn' },
    description: {
      en: 'Receive $25 consultancy fee.',
      vi: 'Nhận $25 phí tư vấn chuyên môn.',
    },
    effect: { kind: 'COLLECT', amount: 25 },
  },
  {
    id: 'cc_street_repairs',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Street Repairs Assessment', vi: 'Phí Tu Sửa Đường Phố' },
    description: {
      en: 'Pay $40 per house and $115 per hotel you own.',
      vi: 'Đóng $40 cho mỗi ngôi nhà và $115 cho mỗi khách sạn bạn sở hữu.',
    },
    effect: { kind: 'REPAIRS', perHouse: 40, perHotel: 115 },
  },
  {
    id: 'cc_beauty',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Beauty Contest Prize', vi: 'Giải Nhì Cuộc Thi Sắc Đẹp' },
    description: {
      en: 'You won second prize in a beauty contest. Collect $10.',
      vi: 'Bạn đạt giải nhì cuộc thi sắc đẹp. Nhận $10.',
    },
    effect: { kind: 'COLLECT', amount: 10 },
  },
  {
    id: 'cc_inherit',
    deck: 'COMMUNITY_CHEST',
    title: { en: 'Inheritance', vi: 'Nhận Tiền Thừa Kế' },
    description: {
      en: 'You inherit $100.',
      vi: 'Bạn nhận được khoản thừa kế $100.',
    },
    effect: { kind: 'COLLECT', amount: 100 },
  },
];

export const ALL_CARDS_BY_ID: Record<string, CardDefinition> = Object.fromEntries(
  [...CHANCE_CARDS, ...COMMUNITY_CHEST_CARDS].map((c) => [c.id, c]),
);
