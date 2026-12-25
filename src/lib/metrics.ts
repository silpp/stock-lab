import type { Dividend, QuarterlyResult } from "./financials";

type Num = number | null;

/** คำนวณเมื่อมีตัวเลขครบทุกตัว ถ้าขาดตัวใดตัวหนึ่งให้คืน null */
function calc(values: Num[], formula: (...numbers: number[]) => number): Num {
  if (values.some((value) => value === null)) return null;
  return formula(...(values as number[]));
}

/** a ÷ b คืน null เมื่อตัวหารเป็นศูนย์หรือติดลบ เพราะผลลัพธ์ไม่มีความหมาย */
function ratio(a: Num, b: Num): Num {
  if (a === null || b === null || b <= 0) return null;
  return a / b;
}

const percent = (a: Num, b: Num) => calc([ratio(a, b)], (r) => r * 100);

/**
 * คำนวณตัวชี้วัดของไตรมาสที่ index โดย rows ต้องเรียงจากเก่าไปใหม่
 * row ใส่เองได้เมื่อดูแบบ 4 ไตรมาสล่าสุดหรือรายปี (ยอดรวมแล้ว) ถ้าไม่ใส่คือดูรายไตรมาส
 */
export function getMetrics(
  rows: QuarterlyResult[],
  index: number,
  row: QuarterlyResult = rows[index],
) {
  const yearAgo = index >= 4 ? rows[index - 4] : null;

  // ผลรวม 4 ไตรมาสล่าสุด (TTM)
  const ttm = (key: "sales_revenue" | "cost_of_sales" | "net_profit" | "profit_total" | "eps"): Num =>
    index < 3
      ? null
      : calc(rows.slice(index - 3, index + 1).map((r) => r[key]), (...n) =>
          n.reduce((sum, value) => sum + value, 0),
        );

  // ค่าเฉลี่ยของต้นงวดและปลายงวด 4 ไตรมาส
  const average = (key: "equity_owners" | "total_assets"): Num =>
    yearAgo === null ? null : calc([row[key], yearAgo[key]], (now, then) => (now + then) / 2);

  const grossProfit = calc([row.sales_revenue, row.cost_of_sales], (s, c) => s - c);
  const ebit = calc([row.profit_before_tax, row.finance_cost], (p, f) => p + f);
  const coreEbit = calc(
    [grossProfit, row.other_income, row.sga],
    (gross, other, sga) => gross + other - sga,
  );
  const ebitda = calc([ebit, row.depreciation], (e, d) => e + d);
  const tax = calc([row.profit_before_tax, row.profit_total], (p, n) => p - n);
  const debt = calc([row.short_term_debt, row.long_term_debt], (s, l) => s + l);
  const debtAndLeases = calc([debt, row.lease_liabilities], (d, l) => d + l);
  const netDebt = calc([debt, row.cash], (d, c) => d - c);

  const freeCashFlow = calc([row.operating_cash_flow, row.capex], (o, c) => o - c);

  const days = (balance: Num, flow: Num) => calc([ratio(balance, flow)], (r) => r * 365);
  const receivableDays = days(row.receivables, ttm("sales_revenue"));
  const inventoryDays = days(row.inventories, ttm("cost_of_sales"));
  const payableDays = days(row.payables, ttm("cost_of_sales"));

  return {
    // กำไร
    grossProfit,
    ebit,
    coreEbit,
    ebitda,
    tax,
    grossMargin: percent(grossProfit, row.sales_revenue),
    sgaToSales: percent(row.sga, row.sales_revenue),
    ebitMargin: percent(ebit, row.sales_revenue),
    coreEbitMargin: percent(coreEbit, row.sales_revenue),
    ebitdaMargin: percent(ebitda, row.sales_revenue),
    netMargin: percent(row.net_profit, row.total_revenue),
    // ผลตอบแทน
    roe: percent(ttm("net_profit"), average("equity_owners")),
    roa: percent(ttm("profit_total"), average("total_assets")),
    // สินทรัพย์และหนี้สิน
    otherCurrentAssets: calc(
      [row.current_assets, row.cash, row.receivables, row.inventories],
      (total, cash, receivables, inventories) => total - cash - receivables - inventories,
    ),
    nonCurrentAssets: calc([row.total_assets, row.current_assets], (t, c) => t - c),
    otherNonCurrentAssets: calc(
      [row.total_assets, row.current_assets, row.ppe, row.right_of_use, row.intangible_assets],
      (total, current, ppe, rightOfUse, intangible) => total - current - ppe - rightOfUse - intangible,
    ),
    otherIntangibles: calc([row.intangible_assets, row.goodwill], (t, g) => t - g),
    goodwillToAssets: percent(row.goodwill, row.total_assets),
    nonCurrentLiabilities: calc([row.total_liabilities, row.current_liabilities], (t, c) => t - c),
    debt,
    debtAndLeases,
    nonInterestLiabilities: calc([row.total_liabilities, debtAndLeases], (t, d) => t - d),
    netDebt,
    minorityInterest: calc([row.total_equity, row.equity_owners], (t, o) => t - o),
    tangibleEquity: calc([row.total_equity, row.intangible_assets], (e, i) => e - i),
    // ความแข็งแรงทางการเงิน
    currentRatio: ratio(row.current_assets, row.current_liabilities),
    debtToEquity: ratio(row.total_liabilities, row.total_equity),
    interestBearingDebtToEquity: ratio(debt, row.total_equity),
    debtAndLeasesToEquity: ratio(debtAndLeases, row.total_equity),
    netDebtToEquity: ratio(netDebt, row.total_equity),
    interestCoverage: ratio(ebit, row.finance_cost),
    // เงินสดและเงินทุนหมุนเวียน
    freeCashFlow,
    freeCashFlowAfterLeases: calc([freeCashFlow, row.lease_payments], (f, l) => f - l),
    receivableDays,
    inventoryDays,
    payableDays,
    cashCycle: calc([receivableDays, inventoryDays, payableDays], (r, i, p) => r + i - p),
    // ต่อหุ้น
    epsTtm: ttm("eps"),
    bookValuePerShare: ratio(
      calc([row.equity_owners, row.perpetual_bonds], (e, p) => e - p),
      row.shares_outstanding,
    ),
  };
}

export type DividendYear = {
  year: number;
  dividend: number;
  eps: Num;
  payout: Num;
};

/** รวมเงินปันผลตามปีของกำไรที่นำมาจ่าย */
export function getDividendYears(
  dividends: Dividend[],
  rows: QuarterlyResult[],
): DividendYear[] {
  const years = [...new Set(dividends.map((d) => Number(d.profit_period_end.slice(0, 4))))];

  return years.map((year) => {
    const items = dividends.filter((d) => d.profit_period_end.startsWith(String(year)));
    const dividend = items.reduce((sum, d) => sum + d.dividend_per_share, 0);
    // ถ้ายังไม่ประกาศปันผลงวดสิ้นปี ยังสรุปอัตราการจ่ายไม่ได้
    const isComplete = items.some((d) => d.profit_period_end.endsWith("-12-31"));
    const quarters = rows.filter((row) => row.fiscal_year === year);
    const eps =
      quarters.length === 4
        ? calc(quarters.map((row) => row.eps), (...n) => n.reduce((a, b) => a + b, 0))
        : null;
    return { year, dividend, eps, payout: isComplete ? percent(dividend, eps) : null };
  });
}

/** ตัวอย่าง: 3Q26 */
export function quarterLabel(row: { fiscal_year: number; quarter: number }) {
  return `${row.quarter}Q${String(row.fiscal_year).slice(-2)}`;
}
