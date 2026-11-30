/** 50 XP ต่อ 1 level · เริ่มที่ Lv.1 · ไม่มีเพดาน */
export const XP_PER_LEVEL = 50;

export function levelOf(xp: number) {
  const safe = Math.max(0, Math.floor(xp || 0));
  const level = Math.floor(safe / XP_PER_LEVEL) + 1;
  const into = safe % XP_PER_LEVEL;
  return { xp: safe, level, into, need: XP_PER_LEVEL, toNext: XP_PER_LEVEL - into, pct: (into / XP_PER_LEVEL) * 100 };
}
