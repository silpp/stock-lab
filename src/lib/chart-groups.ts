import type { Num } from "./change";
import type { Period } from "./periods";
import { ITEMS, type Item } from "./statements";

export type Part = { item: Item; sign: 1 | -1; color: string };
export type ChartGroup = { item: Item; parts: Part[] };

const COLORS = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--c6)"];

/** ชุดกราฟสำเร็จรูป */
export const PRESETS: Record<string, string[]> = {
  ชุดเริ่มต้น: [
    "total_revenue", "expenses", "profit_total/net_profit", "total_assets",
    "liabilitiesAndEquity/total_liabilities", "operating_cash_flow", "grossMargin", "roe",
    "dividendPerShare",
  ],
  การเติบโต: ["total_revenue", "grossProfit", "ebitda", "profit_total/net_profit", "epsTtm"],
  คุมต้นทุน: [
    "expenses", "expenses/cost_of_sales", "expenses/sga", "grossMargin", "sgaToSales",
    "ebitMargin", "netMargin",
  ],
  หนี้และสภาพคล่อง: [
    "liabilitiesByInterest", "netDebt", "total_assets/cash", "netDebtToEquity",
    "interestCoverage", "currentRatio",
  ],
  เงินสด: [
    "operating_cash_flow", "investing_cash_flow", "financing_cash_flow", "freeCashFlow",
    "investing_cash_flow/capex", "cashCycle",
  ],
  // ราคา P/E P/BV จะแสดงเมื่อมีไฟล์ราคาเท่านั้น
  ราคาและปันผล: ["price", "pe", "pbv", "dividendPerShare", "dividendYield"],
};

/**
 * แปลงรายการที่ติ๊กเป็นกราฟ
 * - รายการย่อยที่หัวข้อใหญ่ถูกติ๊กด้วย จะอยู่ในกราฟของหัวข้อที่ใกล้ที่สุด
 * - รายการย่อยที่ติ๊กเดี่ยว ๆ เป็นกราฟของตัวเอง
 */
export function groupCharts(picked: string[]): ChartGroup[] {
  const items = picked.flatMap((id) => ITEMS.get(id) ?? []);
  const selected = new Set(items.map((item) => item.id));
  const hosted = new Map<string, Item[]>();
  const alone = new Set<string>();

  const findHost = (item: Item) => {
    let parent = item.parent;
    while (parent && !selected.has(parent)) parent = ITEMS.get(parent)!.parent;
    return parent;
  };
  // ลบซ้อนลบกลายเป็นบวก จึงคูณเครื่องหมายไปจนถึงหัวข้อใหญ่
  const signTo = (item: Item, host: string) => {
    let sign = 1;
    for (let now = item; now.id !== host; now = ITEMS.get(now.parent!)!) if (now.minus) sign = -sign;
    return sign as 1 | -1;
  };

  for (const item of items) {
    const host = findHost(item);
    const list = host ? (hosted.get(host) ?? []) : [];
    if (!host || list.length >= COLORS.length) alone.add(item.id);
    else hosted.set(host, [...list, item]);
  }

  const seen = new Set<string>();
  return items
    .filter((item) => {
      if (hosted.has(item.id)) return true;
      if (!alone.has(item.id)) return false;
      // รายการเดียวกันที่ติ๊กจากสองแถว แสดงกราฟเดียว
      const twin = items.some((o) => o.id !== item.id && o.key === item.key && hosted.has(o.id));
      if (twin || seen.has(item.key)) return false;
      seen.add(item.key);
      return true;
    })
    .map((item) => ({
      item,
      // สีตามลำดับที่ติ๊ก (ติ๊กเพิ่มแล้วสีเดิมไม่เปลี่ยน) แต่วางตามลำดับในงบ
      parts: (hosted.get(item.id) ?? [])
        .map((part, i) => ({ item: part, sign: signTo(part, item.id), color: COLORS[i] }))
        .sort((a, b) => a.item.order - b.item.order),
    }));
}

/** ส่วนของหัวข้อใหญ่ที่ไม่ได้ติ๊ก หรือบริษัทไม่ได้แยกไว้ */
export function getRest(group: ChartGroup, period: Period): Num {
  const total = period.values[group.item.key];
  if (total == null) return null;
  const sum = group.parts.reduce((a, p) => a + p.sign * (period.values[p.item.key] ?? 0), 0);
  // ต่างกันไม่ถึงพันบาทคือการปัดเศษ
  return Math.abs(total - sum) < 1000 ? 0 : total - sum;
}

/** เอากราฟออก พร้อมรายการย่อยที่แสดงอยู่ในกราฟนั้น */
export function removeChart(picked: string[], group: ChartGroup): string[] {
  const shownElsewhere = new Set(
    groupCharts(picked)
      .filter((g) => g.item.id !== group.item.id)
      .flatMap((g) => g.parts.map((p) => p.item.id)),
  );
  const removed = new Set(group.parts.map((p) => p.item.id));
  return picked.filter((id) => {
    if (removed.has(id)) return false;
    return ITEMS.get(id)?.key !== group.item.key || shownElsewhere.has(id);
  });
}
