import Link from "next/link";
import { ChangeText } from "@/components/change-text";
import { getChange } from "@/lib/change";
import { getAllFinancials, type CompanyFinancials } from "@/lib/financials";
import { formatValue } from "@/lib/format";
import { getPeriods } from "@/lib/periods";
import { getPrices } from "@/lib/prices";
import { pickUnit } from "@/lib/units";

function CompanyCard({ company }: { company: CompanyFinancials }) {
  const { symbol, quarterly_results: results, dividends } = company;
  const prices = getPrices(company.company_id);
  const quarters = getPeriods(results, dividends, prices, "q");
  const latest = quarters.at(-1);
  const ttm = getPeriods(results, dividends, prices, "ttm").at(-1);
  if (!latest || !ttm) return null;

  const yearAgo = quarters.at(-5);
  const unit = pickUnit(results.map((r) => r.total_revenue), 1_000_000_000);
  const years = getPeriods(results, dividends, prices, "y");
  const recent = years.slice(-5);
  const largest = Math.max(...recent.map((y) => Math.abs(y.values.net_profit ?? 0)));

  const headline = (key: string, name: string) => (
    <div>
      {name} {latest.label}
      <b>{formatValue(latest.values[key], "money", unit)}</b>
      <ChangeText change={getChange(latest.values[key], yearAgo?.values[key], "money")} kind="money" /> YoY
    </div>
  );

  return (
    <article className="card">
      <h2><Link className="stock-link" href={`/stocks/${symbol.toLowerCase()}`}>{symbol}</Link></h2>
      <p className="muted">{company.name_th}<br />{company.business}</p>
      <div className="figures">
        {headline("net_profit", "กำไรสุทธิ")}
        {headline("sales_revenue", "รายได้จากการขาย")}
        <div>
          ROE<b>{formatValue(ttm.values.roe, "percent", unit)}</b>
          Net D/E {formatValue(ttm.values.netDebtToEquity, "times", unit)} เท่า
        </div>
        {latest.values.price !== null && (
          <div>
            ราคาสิ้น {latest.label}<b>{formatValue(latest.values.price, "baht", unit)}</b>
            P/E {formatValue(ttm.values.pe, "times", unit)} · P/BV {formatValue(ttm.values.pbv, "times", unit)}
          </div>
        )}
      </div>
      <table className="profit-bars">
        <caption>กำไรสุทธิรายปี ({unit.label})</caption>
        <tbody>
          {recent.map((year) => {
            const profit = year.values.net_profit ?? 0;
            const before = years.find((y) => y.year === year.year - 1);
            return (
              <tr key={year.label}>
                <th scope="row">{year.label}</th>
                <td>
                  <i
                    className={profit < 0 ? "negative" : ""}
                    style={{ width: `${(Math.abs(profit) / largest) * 100}%` }}
                  />
                </td>
                <td>{formatValue(profit, "money", unit)}</td>
                <td><ChangeText change={getChange(profit, before?.values.net_profit, "money")} kind="money" /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </article>
  );
}

export default async function Home() {
  const companies = await getAllFinancials();
  return (
    <>
      <h1>ภาพรวม</h1>
      <p className="note">กดชื่อหุ้นเพื่อดูรายละเอียด</p>
      <div className="cards">
        {companies.map((company) => <CompanyCard key={company.symbol} company={company} />)}
      </div>
    </>
  );
}
