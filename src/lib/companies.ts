import { createClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";

export type AnnualResult = {
  fiscal_year: number;
  net_profit_mb: number;
  filed_on: string;
};

export type Company = {
  symbol: string;
  name_th: string;
  business: string;
  annual_results: AnnualResult[];
};

export async function getCompanies(): Promise<Company[]> {
  "use cache";
  cacheLife("minutes"); // เก็บผลไว้ใช้ซ้ำ แล้วดึงข้อมูลใหม่ทุกราว 1 นาที

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("ยังไม่ได้ตั้งค่า SUPABASE_URL หรือ SUPABASE_PUBLISHABLE_KEY");
  }

  const { data, error } = await createClient(url, key)
    .from("companies")
    .select(
      "symbol, name_th, business, annual_results (fiscal_year, net_profit_mb, filed_on)",
    )
    .order("symbol")
    .order("fiscal_year", { referencedTable: "annual_results" });

  if (error) throw new Error(`อ่านข้อมูลจาก Supabase ไม่ได้: ${error.message}`);
  return data;
}
