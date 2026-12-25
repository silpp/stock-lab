export type Num = number | null;
export type Kind = "money" | "percent" | "times" | "days" | "baht" | "shares";

export type Change = {
  /** ค่าที่ใช้วาดกราฟ เป็น null เมื่อคิดเป็นตัวเลขแล้วไม่มีความหมาย */
  value: Num;
  /** บอกเป็นคำแทนตัวเลข เช่น "พลิกเป็นบวก" */
  words?: string;
  direction: "up" | "down" | "same";
};

const isRatio = (kind: Kind) => kind === "percent" || kind === "times" || kind === "days";

const direction = (value: number): Change["direction"] =>
  value > 0 ? "up" : value < 0 ? "down" : "same";

/** เทียบค่าปัจจุบันกับค่าก่อนหน้า: อัตราส่วนบอกเป็นส่วนต่าง ตัวเลขอื่นบอกเป็น % */
export function getChange(now: Num | undefined, before: Num | undefined, kind: Kind): Change {
  if (now == null || before == null) return { value: null, direction: "same" };
  if (isRatio(kind)) return { value: now - before, direction: direction(now - before) };

  // ฐานเป็นศูนย์หรือติดลบ คิด % แล้วเข้าใจผิดได้ จึงบอกเป็นคำ
  if (before === 0) {
    return { value: null, words: now === 0 ? "–" : "ปีก่อนเป็น 0", direction: "same" };
  }
  if (before < 0) {
    const words = now >= 0 ? "พลิกเป็นบวก" : now > before ? "ติดลบน้อยลง" : "ติดลบมากขึ้น";
    return { value: null, words, direction: direction(now - before) };
  }
  const value = (now / before - 1) * 100;
  return { value, words: now < 0 ? "พลิกเป็นลบ" : undefined, direction: direction(value) };
}
