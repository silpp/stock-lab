import { getChange, type Kind, type Num } from "./change";
import type { CompanyFinancials } from "./financials";
import { getPeriods } from "./periods";
import type { Price } from "./prices";
import { ITEMS } from "./statements";

export type Condition = { metric: string; operator: ">=" | "<="; value: number };
export type ScreenerStock = { symbol: string; values: Record<string, Num> };
export type Metric = { key: string; name: string; kind: Kind; needsPrice: boolean };

const RATIOS = [
  "grossMargin", "ebitdaMargin", "netMargin", "roe", "roa", "debtToEquity", "netDebtToEquity",
  "interestCoverage", "currentRatio", "cashCycle", "pe", "pbv", "dividendYield",
];

/** ตัวชี้วัดที่ใช้ตั้งเงื่อนไขได้ */
export const METRICS: Metric[] = [
  { key: "salesGrowth", name: "รายได้โต YoY", kind: "percent", needsPrice: false },
  { key: "profitGrowth", name: "กำไรสุทธิโต YoY", kind: "percent", needsPrice: false },
  ...RATIOS.map((key) => {
    const { name, kind, needsPrice } = ITEMS.get(key)!;
    return { key, name, kind, needsPrice };
  }),
];

/** ค่าล่าสุดแบบ 4 ไตรมาส ของหุ้นหนึ่งตัว */
export function getScreenerStock(company: CompanyFinancials, prices: Price[]): ScreenerStock {
  const periods = getPeriods(company.quarterly_results, company.dividends, prices, "ttm");
  const now = periods.at(-1)?.values ?? {};
  const before = periods.at(-5)?.values ?? {};
  return {
    symbol: company.symbol,
    values: {
      ...Object.fromEntries(RATIOS.map((key) => [key, now[key] ?? null])),
      salesGrowth: getChange(now.sales_revenue, before.sales_revenue, "money").value,
      profitGrowth: getChange(now.net_profit, before.net_profit, "money").value,
    },
  };
}

/** ไม่มีข้อมูลถือว่าไม่ผ่าน */
export function passes(stock: ScreenerStock, { metric, operator, value }: Condition) {
  const actual = stock.values[metric];
  if (actual == null) return false;
  return operator === ">=" ? actual >= value : actual <= value;
}
