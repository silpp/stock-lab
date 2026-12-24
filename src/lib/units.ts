export type Unit = { label: string; divisor: number };

export const MILLION: Unit = { label: "ล้านบาท", divisor: 1_000_000 };
export const THOUSAND: Unit = { label: "พันบาท", divisor: 1_000 };

/** เลือกหน่วยที่แสดง: ค่าที่ใหญ่ที่สุดถึงเกณฑ์ใช้ล้านบาท ไม่ถึงใช้พันบาท */
export function pickUnit(values: (number | null)[], millionFrom: number): Unit {
  const largest = Math.max(0, ...values.map((value) => Math.abs(value ?? 0)));
  return largest >= millionFrom ? MILLION : THOUSAND;
}
