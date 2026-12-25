import type { Metadata } from "next";
import { Screener } from "@/components/screener";
import { getAllFinancials } from "@/lib/financials";
import { getPrices } from "@/lib/prices";
import { getScreenerStock } from "@/lib/screener";

export const metadata: Metadata = { title: "คัดกรองหุ้น | Stock Lab" };

export default async function ScreenerPage() {
  const companies = await getAllFinancials();
  const prices = companies.map(({ company_id }) => getPrices(company_id));
  return (
    <Screener
      stocks={companies.map((company, i) => getScreenerStock(company, prices[i]))}
      hasPrices={prices.some((list) => list.length > 0)}
    />
  );
}
