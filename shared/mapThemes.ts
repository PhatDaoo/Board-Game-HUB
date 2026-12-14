import { getTile } from './boardData';
import { Locale, LocalizedText, MapThemeId } from './types';

interface TileNameOverride {
  name: LocalizedText;
  shortName: LocalizedText;
}

export const VIETNAM_TILE_NAMES: Record<number, TileNameOverride> = {
  0: { name: { vi: 'BẮT ĐẦU', en: 'GO' }, shortName: { vi: 'BẮT ĐẦU', en: 'GO' } },
  1: { name: { vi: 'Phố Cổ Hà Nội', en: 'Hanoi Old Quarter' }, shortName: { vi: 'Phố Cổ HN', en: 'Old Quarter' } },
  2: { name: { vi: 'Khí Vận', en: 'Community Chest' }, shortName: { vi: 'Khí Vận', en: 'Chest' } },
  3: { name: { vi: 'Chợ Đồng Xuân', en: 'Dong Xuan Market' }, shortName: { vi: 'Đồng Xuân', en: 'Dong Xuan' } },
  4: { name: { vi: 'Thuế Thu Nhập', en: 'Income Tax' }, shortName: { vi: 'Thuế TN', en: 'Income Tax' } },
  5: { name: { vi: 'Ga Hà Nội', en: 'Hanoi Station' }, shortName: { vi: 'Ga Hà Nội', en: 'Hanoi Stn' } },
  6: { name: { vi: 'Hồ Hoàn Kiếm', en: 'Hoan Kiem Lake' }, shortName: { vi: 'Hoàn Kiếm', en: 'Hoan Kiem' } },
  7: { name: { vi: 'Cơ Hội', en: 'Chance' }, shortName: { vi: 'Cơ Hội', en: 'Chance' } },
  8: { name: { vi: 'Vịnh Hạ Long', en: 'Ha Long Bay' }, shortName: { vi: 'Hạ Long', en: 'Ha Long' } },
  9: { name: { vi: 'Thị Trấn Sa Pa', en: 'Sa Pa Town' }, shortName: { vi: 'Sa Pa', en: 'Sa Pa' } },
  10: { name: { vi: 'Nhà Tù / Thăm Tù', en: 'Jail / Just Visiting' }, shortName: { vi: 'Nhà Tù', en: 'Jail' } },
  11: { name: { vi: 'Cố Đô Huế', en: 'Imperial Hue' }, shortName: { vi: 'Cố Đô Huế', en: 'Hue' } },
  12: { name: { vi: 'Điện Lực EVN', en: 'EVN Electric' }, shortName: { vi: 'Điện EVN', en: 'EVN Power' } },
  13: { name: { vi: 'Phố Cổ Hội An', en: 'Hoi An Ancient Town' }, shortName: { vi: 'Hội An', en: 'Hoi An' } },
  14: { name: { vi: 'Bà Nà Hills', en: 'Ba Na Hills' }, shortName: { vi: 'Bà Nà', en: 'Ba Na' } },
  15: { name: { vi: 'Ga Đà Nẵng', en: 'Da Nang Station' }, shortName: { vi: 'Ga Đà Nẵng', en: 'Da Nang Stn' } },
  16: { name: { vi: 'Cầu Rồng Đà Nẵng', en: 'Dragon Bridge' }, shortName: { vi: 'Cầu Rồng', en: 'Dragon Br.' } },
  17: { name: { vi: 'Khí Vận', en: 'Community Chest' }, shortName: { vi: 'Khí Vận', en: 'Chest' } },
  18: { name: { vi: 'Biển Mỹ Khê', en: 'My Khe Beach' }, shortName: { vi: 'Mỹ Khê', en: 'My Khe' } },
  19: { name: { vi: 'Bán Đảo Sơn Trà', en: 'Son Tra Peninsula' }, shortName: { vi: 'Sơn Trà', en: 'Son Tra' } },
  20: { name: { vi: 'Đỗ Xe Miễn Phí', en: 'Free Parking' }, shortName: { vi: 'Đỗ Xe MP', en: 'Free Park' } },
  21: { name: { vi: 'Vịnh Nha Trang', en: 'Nha Trang Bay' }, shortName: { vi: 'Nha Trang', en: 'Nha Trang' } },
  22: { name: { vi: 'Cơ Hội', en: 'Chance' }, shortName: { vi: 'Cơ Hội', en: 'Chance' } },
  23: { name: { vi: 'Thành Phố Đà Lạt', en: 'Da Lat City' }, shortName: { vi: 'Đà Lạt', en: 'Da Lat' } },
  24: { name: { vi: 'Đồi Cát Mũi Né', en: 'Mui Ne Dunes' }, shortName: { vi: 'Mũi Né', en: 'Mui Ne' } },
  25: { name: { vi: 'Ga Sài Gòn', en: 'Saigon Station' }, shortName: { vi: 'Ga Sài Gòn', en: 'Saigon Stn' } },
  26: { name: { vi: 'Bãi Sau Vũng Tàu', en: 'Vung Tau Beach' }, shortName: { vi: 'Vũng Tàu', en: 'Vung Tau' } },
  27: { name: { vi: 'Bến Ninh Kiều', en: 'Ninh Kieu Wharf' }, shortName: { vi: 'Cần Thơ', en: 'Can Tho' } },
  28: { name: { vi: 'Cấp Nước SAWACO', en: 'SAWACO Water' }, shortName: { vi: 'Nước Sạch', en: 'SAWACO' } },
  29: { name: { vi: 'Đảo Ngọc Phú Quốc', en: 'Phu Quoc Island' }, shortName: { vi: 'Phú Quốc', en: 'Phu Quoc' } },
  30: { name: { vi: 'Vào Tù', en: 'Go To Jail' }, shortName: { vi: 'Vào Tù', en: 'Go To Jail' } },
  31: { name: { vi: 'Chợ Bến Thành', en: 'Ben Thanh Market' }, shortName: { vi: 'Bến Thành', en: 'Ben Thanh' } },
  32: { name: { vi: 'Phố Đi Bộ Nguyễn Huệ', en: 'Nguyen Hue Walking St' }, shortName: { vi: 'Nguyễn Huệ', en: 'Nguyen Hue' } },
  33: { name: { vi: 'Khí Vận', en: 'Community Chest' }, shortName: { vi: 'Khí Vận', en: 'Chest' } },
  34: { name: { vi: 'Khu Đô Thị Thảo Điền', en: 'Thao Dien District' }, shortName: { vi: 'Thảo Điền', en: 'Thao Dien' } },
  35: { name: { vi: 'Cảng Cát Lái', en: 'Cat Lai Port' }, shortName: { vi: 'Cảng Cát Lái', en: 'Cat Lai' } },
  36: { name: { vi: 'Cơ Hội', en: 'Chance' }, shortName: { vi: 'Cơ Hội', en: 'Chance' } },
  37: { name: { vi: 'Bến Bạch Đằng', en: 'Bach Dang Pier' }, shortName: { vi: 'Bạch Đằng', en: 'Bach Dang' } },
  38: { name: { vi: 'Thuế Xa Xỉ', en: 'Luxury Tax' }, shortName: { vi: 'Thuế Xa Xỉ', en: 'Luxury Tax' } },
  39: { name: { vi: 'Tòa Tháp Landmark 81', en: 'Landmark 81 Tower' }, shortName: { vi: 'Landmark 81', en: 'Landmark 81' } },
};

export function getTileDisplayName(tileId: number, theme: MapThemeId, locale: Locale): string {
  if (theme === 'vietnam' && VIETNAM_TILE_NAMES[tileId]) {
    return VIETNAM_TILE_NAMES[tileId].name[locale];
  }
  return getTile(tileId).name[locale];
}

export function getTileShortName(tileId: number, theme: MapThemeId, locale: Locale): string {
  if (theme === 'vietnam' && VIETNAM_TILE_NAMES[tileId]) {
    return VIETNAM_TILE_NAMES[tileId].shortName[locale];
  }
  return getTile(tileId).shortName[locale];
}
