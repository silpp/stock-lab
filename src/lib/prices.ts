import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Price = { fiscal_year: number; quarter: number; close: number };

const HEADER = "company_id,fiscal_year,quarter,close";

/** แปลงข้อความใน CSV เป็นราคาของหุ้นตัวเดียว */
export function parsePrices(text: string, companyId: number): Price[] {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  if (header !== HEADER) {
    throw new Error(`บรรทัดแรกของ prices.local.csv ต้องเป็น ${HEADER}`);
  }
  return lines
    .map((line) => line.split(",").map(Number))
    .filter(([id]) => id === companyId)
    .map(([, fiscal_year, quarter, close]) => ({ fiscal_year, quarter, close }));
}

/**
 * ราคาปิดสิ้นไตรมาส อ่านจาก data/prices.local.csv ซึ่งไม่ขึ้น GitHub
 * บน Vercel ไม่มีไฟล์นี้ จึงได้รายการว่าง และหน้าเว็บจะซ่อนทุกอย่างที่ใช้ราคา
 */
export function getPrices(companyId: number): Price[] {
  const file = join(process.cwd(), "data", "prices.local.csv");
  if (process.env.VERCEL || !existsSync(file)) return [];
  return parsePrices(readFileSync(file, "utf8"), companyId);
}
