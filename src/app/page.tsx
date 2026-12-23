import { getCompanies, type Company } from "@/lib/companies";
import { growthPercent } from "@/lib/growth";

const number = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });

function CompanyCard({ company }: { company: Company }) {
  const results = company.annual_results;

  return (
    <section className="rounded-xl border border-zinc-300 p-5 dark:border-zinc-700">
      <h2 className="text-xl font-semibold">{company.symbol}</h2>
      <p className="text-sm">{company.name_th}</p>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {company.business}
      </p>

      <table className="mt-4 w-full text-right text-sm tabular-nums">
        <caption className="sr-only">
          กำไรสุทธิรายปีของ {company.symbol}
        </caption>
        <thead>
          <tr className="border-b border-zinc-300 dark:border-zinc-700">
            <th scope="col" className="py-2 text-left">ปี</th>
            <th scope="col">กำไรสุทธิ (ล้านบาท)</th>
            <th scope="col">เทียบปีก่อน</th>
          </tr>
        </thead>
        <tbody>
          {results.map((row, index) => {
            const growth = growthPercent(
              row.net_profit_mb,
              results[index - 1]?.net_profit_mb,
            );
            return (
              <tr key={row.fiscal_year}>
                <th scope="row" className="py-1.5 text-left font-normal">
                  {row.fiscal_year}
                </th>
                <td>{number.format(row.net_profit_mb)}</td>
                <td>
                  {growth === null
                    ? "–"
                    : `${growth > 0 ? "+" : ""}${growth.toFixed(1)}%`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export default async function Home() {
  const companies = await getCompanies();

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <h1 className="text-3xl font-bold">Stock Lab</h1>
      <p className="mt-2">กำไรสุทธิ 5 ปีของหุ้นที่กำลังศึกษา</p>

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {companies.map((company) => (
          <CompanyCard key={company.symbol} company={company} />
        ))}
      </div>

      <footer className="mt-8 text-sm text-zinc-600 dark:text-zinc-400">
        ที่มา: แบบ F45 ที่บริษัทยื่นต่อตลาดหลักทรัพย์ฯ ·
        ทำเพื่อการเรียนรู้ ไม่ใช่คำแนะนำการลงทุน
      </footer>
    </main>
  );
}
