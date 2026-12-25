import type { Metadata } from "next";
import { QuarterlyTable } from "@/components/quarterly-table";
import { getAllFinancials } from "@/lib/financials";
import { getMetrics, quarterLabel } from "@/lib/metrics";

export const metadata: Metadata = { title: "ผลประกอบการรายไตรมาส | Stock Lab" };

export default async function QuarterlyPage() {
  const companies = await getAllFinancials();
  // ส่งไปเฉพาะตัวเลขที่ใช้ในตาราง หน้าเว็บจะได้เบา
  const stocks = companies.map(({ symbol, quarterly_results: results }) => ({
    symbol,
    quarters: results.map((row, i) => {
      const { grossMargin, ebitda } = getMetrics(results, i);
      const { sales_revenue, net_profit } = row;
      return {
        label: quarterLabel(row),
        filedOn: row.filed_on,
        values: { sales_revenue, grossMargin, ebitda, net_profit },
      };
    }),
  }));
  return <QuarterlyTable stocks={stocks} />;
}
