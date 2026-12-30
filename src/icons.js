// 직접 그린 작은 그림들
const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`, F = 'fill="currentColor" stroke="none"';
export const GIFT = {
  wide: { name: "큰 렌즈", what: "불빛이 넓어집니다", icon: I('<circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="9" stroke-dasharray="3.5 3"/>') },
  strong: { name: "밝은 심지", what: "불빛 안의 배가 더 빨리 돕니다", icon: I('<path d="M12 3c4 5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2-6 6-11z"/><path d="M12 12c1.6 1.9 2.2 2.8 2.2 4a2.2 2.2 0 0 1-4.4 0c0-1.2.6-2.1 2.2-4z"/>') },
  swift: { name: "순풍", what: "불빛 안의 배가 빨라집니다", icon: I('<path d="M3 9h11a2.8 2.8 0 1 0-2.8-2.800M3 13h15.500a2.7 2.7 0 1 1-2.7 2.700M3 17h8"/>') },
  buoy: { name: "부표", what: "밤마다 처음 바위에 닿은 배는 튕겨 나옵니다", icon: I('<path d="M9 11h6l2.5 7h-11zM12 11V6"/><circle cx="12" cy="4.5" r="1.5" fill="currentColor"/><path d="M3 21c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/>') },
  bell: { name: "항구 종", what: "이어 넣는 시간이 5초로 늘어납니다", icon: I('<path d="M12 4a5.5 5.5 0 0 1 5.5 5.500c0 5 2 6.5 2 6.500h-15s2-1.5 2-6.500A5.5 5.5 0 0 1 12 4zM12 2v2M10 19a2 2 0 0 0 4 0"/>') },
  repair: { name: "수리", what: "기회를 하나 되찾습니다", icon: I('<path d="M14 6.500a4.5 4.5 0 0 0 5.8 5.800L11 21a2.5 2.5 0 0 1-3.6-3.600z"/><path d="M19.8 12.3 21 8l-3 1-1.5-1.5 1-3-3.5 2"/>') },
};
export const SHIP = I(`<path d="M11 3v11H4zM13 6l6 8h-6zM3 16h18l-3 5H6z" ${F}/>`);
export const SKY = { calm: "잔잔한 밤", wind: "바람", fog: "안개", bolt: "벼락", storm: "폭풍" };
export const FLASH = I(`<circle cx="12" cy="12" r="3.6" ${F}/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>`);
