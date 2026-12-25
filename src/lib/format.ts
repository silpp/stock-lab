import type { Change, Kind, Num } from "./change";
import type { Unit } from "./units";

const formatter = (digits: number) =>
  new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: "negative", // ไม่แสดง -0
  });
const formatters = [formatter(0), formatter(1), formatter(2)];

export const formatNumber = (value: number, digits = 0) => formatters[digits].format(value);

const DIGITS: Record<Kind, number> = {
  money: 0, shares: 0, days: 0, percent: 1, times: 2, baht: 2,
};

/** ตัวหารที่ใช้ก่อนแสดงผล เงินขึ้นกับหน่วยของหุ้นตัวนั้น */
export const divisorOf = (kind: Kind, unit: Unit) =>
  kind === "money" ? unit.divisor : kind === "shares" ? 1_000_000 : 1;

export const unitLabel = (kind: Kind, unit: Unit) =>
  ({
    money: unit.label, percent: "%", times: "เท่า", days: "วัน", baht: "บาท", shares: "ล้านหุ้น",
  })[kind];

export function formatValue(value: Num | undefined, kind: Kind, unit: Unit) {
  if (value == null) return "–";
  const text = formatNumber(value / divisorOf(kind, unit), DIGITS[kind]);
  return kind === "percent" ? `${text}%` : text;
}

/** รายจ่ายแสดงในวงเล็บแบบงบการเงิน เช่น (1,234) */
export function formatSigned(value: Num | undefined, kind: Kind, unit: Unit, minus = false) {
  if (value == null || !minus || value === 0) return formatValue(value, kind, unit);
  return value > 0 ? `(${formatValue(value, kind, unit)})` : formatValue(-value, kind, unit);
}

export function formatChange(change: Change, kind: Kind) {
  if (change.words) return change.words;
  if (change.value === null) return "–";
  const sign = change.value > 0 ? "+" : "";
  if (kind === "percent") return `${sign}${formatNumber(change.value, 1)} จุด`;
  if (kind === "times") return `${sign}${formatNumber(change.value, 2)} เท่า`;
  if (kind === "days") return `${sign}${formatNumber(change.value)} วัน`;
  return `${sign}${formatNumber(change.value, 1)}%`;
}

const MONTHS = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

/** "2026-09-24" → "24 ก.ย. 2026" */
export function formatDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}
