/** % เปลี่ยนแปลงจากปีก่อน คืน null เมื่อฐานเป็นศูนย์หรือขาดทุน เพราะ % ไม่มีความหมาย */
export function growthPercent(
  current: number,
  previous: number | undefined,
): number | null {
  if (previous === undefined || previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}
