import type { Num } from "./change";
import type { Dividend, QuarterlyResult } from "./financials";
import { getMetrics, quarterLabel } from "./metrics";
import type { Price } from "./prices";

/** q = รายไตรมาส, ttm = 4 ไตรมาสล่าสุดรวมกัน, y = รายปี */
export type Mode = "q" | "ttm" | "y";

export type Period = {
  label: string;
  year: number;
  quarter: number;
  /** ค่าทุกรายการของงวดนี้ อ้างด้วยชื่อ เช่น values.net_profit */
  values: Record<string, Num>;
  /** เงินปันผลที่จ่ายในงวดนี้ */
  payments: Dividend[];
};

/** ข้อมูลเงินปันผลใน data/dividends.csv เริ่มจ่ายตั้งแต่ปีนี้ */
export const DIVIDENDS_SINCE = 2021;

/** ตัวเลขที่เป็นยอดสะสมระหว่างงวด จึงบวก 4 ไตรมาสได้ ส่วนงบดุลใช้ยอด ณ สิ้นงวด */
const FLOWS = [
  "sales_revenue", "other_income", "total_revenue", "cost_of_sales", "sga", "other_gains",
  "associates_profit", "finance_cost", "profit_before_tax", "profit_total", "net_profit", "eps",
  "depreciation", "operating_cash_flow", "investing_cash_flow", "financing_cash_flow", "capex",
  "lease_payments", "dividends_paid", "perpetual_interest",
] as const;

const add = (...values: Num[]): Num =>
  values.reduce<Num>((sum, v) => (sum === null || v === null ? null : sum + v), 0);
const subtract = (total: Num, ...parts: Num[]): Num => {
  const sum = add(...parts);
  return total === null || sum === null ? null : total - sum;
};
const divide = (a: Num, b: Num): Num => (a === null || b === null || b <= 0 ? null : a / b);

/** เลขลำดับไตรมาส ใช้เทียบว่าไตรมาสไหนมาก่อน */
const order = (year: number, quarter: number) => year * 4 + quarter - 1;
const paidIn = ({ payment_date: date }: Dividend) =>
  order(Number(date.slice(0, 4)), Math.ceil(Number(date.slice(5, 7)) / 3));

function getPeriod(
  rows: QuarterlyResult[],
  index: number,
  mode: Mode,
  dividends: Dividend[],
  prices: Price[],
): Period {
  const base = rows[index];
  const last = order(base.fiscal_year, base.quarter);
  const span = mode === "q" ? 1 : 4;

  // รวม 4 ไตรมาสเมื่อดูแบบ TTM หรือรายปี ถ้ามีไม่ครบให้เป็น null
  const row: QuarterlyResult = { ...base };
  if (mode !== "q") {
    const recent = index < 3 ? null : rows.slice(index - 3, index + 1);
    const sums = FLOWS.map((key) => [key, recent ? add(...recent.map((r) => r[key])) : null]);
    Object.assign(row, Object.fromEntries(sums));
  }

  const m = getMetrics(rows, index, row);
  const expenses = subtract(add(row.total_revenue, row.associates_profit), m.ebit);
  const paid = (quarters: number): Dividend[] =>
    dividends.filter((d) => paidIn(d) <= last && paidIn(d) > last - quarters);
  const dividendPerShare = (quarters: number): Num =>
    last - quarters + 1 < order(DIVIDENDS_SINCE, 1)
      ? null
      : paid(quarters).reduce((sum, d) => sum + d.dividend_per_share, 0);
  const price =
    prices.find((p) => p.fiscal_year === base.fiscal_year && p.quarter === base.quarter)?.close ??
    null;
  const dividendYield = divide(dividendPerShare(4), price);

  return {
    label: mode === "y" ? String(base.fiscal_year) : quarterLabel(base),
    year: base.fiscal_year,
    quarter: base.quarter,
    payments: paid(span),
    values: {
      ...(row as unknown as Record<string, Num>),
      ...m,
      // ค่าใช้จ่ายรวมก่อนดอกเบี้ยและภาษี
      expenses,
      // รายการย่อยที่รับส่วนต่าง เพื่อให้บวกกันได้เท่ากับหัวข้อใหญ่
      revenueOther: subtract(row.total_revenue, row.sales_revenue, row.other_income),
      expensesOther: subtract(expenses, row.cost_of_sales, row.sga),
      minorityProfit: subtract(row.profit_total, row.net_profit),
      otherCurrentLiabilities: subtract(row.current_liabilities, row.payables, row.short_term_debt),
      otherNonCurrentLiabilities: subtract(m.nonCurrentLiabilities, row.long_term_debt),
      otherOwnersEquity: subtract(row.equity_owners, row.retained_earnings, row.perpetual_bonds),
      liabilitiesAndEquity: add(row.total_liabilities, row.total_equity),
      liabilitiesByInterest: row.total_liabilities,
      operatingOther: subtract(row.operating_cash_flow, row.profit_total, row.depreciation),
      investingOther: add(row.investing_cash_flow, row.capex),
      financingOther: add(
        row.financing_cash_flow, row.lease_payments, row.dividends_paid, row.perpetual_interest,
      ),
      netCashFlow: add(row.operating_cash_flow, row.investing_cash_flow, row.financing_cash_flow),
      // ต่อหุ้นและมูลค่า
      dividendPerShare: dividendPerShare(span),
      dividendYield: dividendYield === null ? null : dividendYield * 100,
      price,
      pe: divide(price, m.epsTtm),
      pbv: divide(price, m.bookValuePerShare),
    },
  };
}

/** rows ต้องเรียงจากเก่าไปใหม่ ผลลัพธ์เรียงจากเก่าไปใหม่เช่นกัน */
export function getPeriods(
  rows: QuarterlyResult[],
  dividends: Dividend[],
  prices: Price[],
  mode: Mode,
): Period[] {
  return rows.flatMap((row, index) => {
    // รายปีใช้เฉพาะปีที่จบแล้วและมีครบ 4 ไตรมาส
    if (mode === "y" && (row.quarter !== 4 || index < 3)) return [];
    return [getPeriod(rows, index, mode, dividends, prices)];
  });
}

/** งวดแรกที่แสดง: TTM ต้องมีครบ 4 ไตรมาสก่อน (งวดก่อนหน้ายังใช้คิด %YoY ของงบดุล) */
export const firstShown = (mode: Mode) => (mode === "ttm" ? 3 : 0);

/** จำนวนงวดที่ย้อนไปหาปีก่อน */
export const periodsPerYear = (mode: Mode) => (mode === "y" ? 1 : 4);
