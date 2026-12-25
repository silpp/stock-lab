import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StockDashboard } from "@/components/stock-dashboard";
import { getAllFinancials, getCompanyFinancials } from "@/lib/financials";
import { getPrices } from "@/lib/prices";

// บอก Next.js ให้สร้างหน้าของหุ้นทุกตัวในฐานข้อมูลไว้ล่วงหน้า
export async function generateStaticParams() {
  const companies = await getAllFinancials();
  return companies.map(({ symbol }) => ({ symbol: symbol.toLowerCase() }));
}

export async function generateMetadata({
  params,
}: PageProps<"/stocks/[symbol]">): Promise<Metadata> {
  const { symbol } = await params;
  return { title: `${symbol.toUpperCase()} | Stock Lab` };
}

export default async function StockPage({ params }: PageProps<"/stocks/[symbol]">) {
  const { symbol } = await params;
  const company = await getCompanyFinancials(symbol.toUpperCase());
  if (!company) notFound();

  const stocks = (await getAllFinancials()).map(({ symbol, name_th, business }) => ({
    symbol, name_th, business,
  }));

  return (
    <StockDashboard
      key={company.symbol}
      company={company}
      prices={getPrices(company.company_id)}
      stocks={stocks}
    />
  );
}
