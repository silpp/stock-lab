import { createClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";

type Num = number | null;

/** หน่วยเป็นบาท ยกเว้น eps (บาทต่อหุ้น) และ shares_outstanding (หุ้น) */
export type QuarterlyResult = {
  fiscal_year: number;
  quarter: number;
  sales_revenue: Num;
  other_income: Num;
  total_revenue: number;
  cost_of_sales: Num;
  sga: Num;
  other_gains: Num;
  associates_profit: Num;
  finance_cost: Num;
  profit_before_tax: Num;
  profit_total: Num;
  net_profit: number;
  eps: Num;
  depreciation: Num;
  operating_cash_flow: Num;
  investing_cash_flow: Num;
  financing_cash_flow: Num;
  capex: Num;
  lease_payments: Num;
  dividends_paid: Num;
  perpetual_interest: Num;
  cash: Num;
  receivables: Num;
  inventories: Num;
  current_assets: Num;
  ppe: Num;
  right_of_use: Num;
  goodwill: Num;
  intangible_assets: Num;
  total_assets: Num;
  payables: Num;
  current_liabilities: Num;
  total_liabilities: Num;
  short_term_debt: Num;
  long_term_debt: Num;
  lease_liabilities: Num;
  retained_earnings: Num;
  perpetual_bonds: Num;
  equity_owners: Num;
  total_equity: Num;
  shares_outstanding: Num;
  filed_on: string;
};

export type Dividend = {
  ex_date: string;
  payment_date: string;
  profit_period_end: string;
  dividend_per_share: number;
};

export type CompanyFinancials = {
  company_id: number;
  symbol: string;
  name_th: string;
  business: string;
  quarterly_results: QuarterlyResult[];
  dividends: Dividend[];
};

/** งบและปันผลของหุ้นทุกตัว เรียงงบจากเก่าไปใหม่ */
export async function getAllFinancials(): Promise<CompanyFinancials[]> {
  "use cache";
  cacheLife("minutes");

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("ยังไม่ได้ตั้งค่า SUPABASE_URL หรือ SUPABASE_PUBLISHABLE_KEY");
  }

  const { data, error } = await createClient(url, key)
    .from("companies")
    .select("company_id, symbol, name_th, business, quarterly_results (*), dividends (*)")
    .order("symbol")
    .order("fiscal_year", { referencedTable: "quarterly_results" })
    .order("quarter", { referencedTable: "quarterly_results" })
    .order("ex_date", { referencedTable: "dividends" });

  if (error) throw new Error(`อ่านข้อมูลจาก Supabase ไม่ได้: ${error.message}`);
  return data;
}

/** คืน null เมื่อไม่มีหุ้นตัวนี้ในฐานข้อมูล */
export async function getCompanyFinancials(symbol: string): Promise<CompanyFinancials | null> {
  const companies = await getAllFinancials();
  return companies.find((company) => company.symbol === symbol) ?? null;
}
