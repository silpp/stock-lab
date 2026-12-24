import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FinancialTable, type TableRow } from "@/components/financial-table";
import { QuarterlyChart } from "@/components/quarterly-chart";
import { getCompanies } from "@/lib/companies";
import { getCompanyFinancials, type QuarterlyResult } from "@/lib/financials";
import { getDividendYears, getMetrics, quarterLabel } from "@/lib/metrics";
import { pickUnit } from "@/lib/units";

type Metrics = ReturnType<typeof getMetrics>;

const SECTIONS = [
  ["income", "กำไรขาดทุน"],
  ["margins", "อัตรากำไร"],
  ["assets", "สินทรัพย์"],
  ["liabilities", "หนี้สินและทุน"],
  ["ratios", "ความแข็งแรง"],
  ["cash-flow", "กระแสเงินสด"],
  ["per-share", "ต่อหุ้น"],
  ["dividends", "ปันผล"],
];

const baht = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// บอก Next.js ให้สร้างหน้าของหุ้นทุกตัวในฐานข้อมูลไว้ล่วงหน้า
export async function generateStaticParams() {
  const companies = await getCompanies();
  return companies.map(({ symbol }) => ({ symbol: symbol.toLowerCase() }));
}

export async function generateMetadata({
  params,
}: PageProps<"/stocks/[symbol]">): Promise<Metadata> {
  const { symbol } = await params;
  return { title: `${symbol.toUpperCase()} | Stock Lab` };
}

export default async function StockPage({
  params,
}: PageProps<"/stocks/[symbol]">) {
  const { symbol } = await params;
  const company = await getCompanyFinancials(symbol.toUpperCase());
  if (!company) notFound();

  const results = company.quarterly_results;
  const metrics = results.map((_, i) => getMetrics(results, i));
  const labels = results.map(quarterLabel);
  const unit = pickUnit(results.map((row) => row.total_revenue), 1_000_000_000);
  const dividendYears = getDividendYears(company.dividends, results).reverse();

  // กราฟเรียงเก่าไปใหม่ ส่วนตารางเรียงใหม่ไปเก่า
  const periods = labels.toReversed();
  const raw = (
    label: string,
    key: Exclude<keyof QuarterlyResult, "filed_on">,
    options?: Partial<TableRow>,
  ): TableRow => ({ label, values: results.map((row) => row[key]).reverse(), ...options });
  const metric = (
    label: string,
    key: keyof Metrics,
    options?: Partial<TableRow>,
  ): TableRow => ({ label, values: metrics.map((row) => row[key]).reverse(), ...options });

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <Link href="/" className="text-sm underline">
        ← กลับหน้าแรก
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{company.symbol}</h1>
      <p>{company.name_th}</p>

      {results.length === 0 ? (
        <p className="mt-8">ยังไม่มีข้อมูลรายไตรมาส</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            งบการเงินรวม {results.length} ไตรมาส ({labels[0]}–{periods[0]}) หน่วย: {unit.label}
            ยกเว้นที่ระบุไว้
          </p>

          <nav aria-label="หัวข้อในหน้านี้" className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {SECTIONS.map(([id, title]) => (
              <a key={id} href={`#${id}`} className="underline">{title}</a>
            ))}
          </nav>

          <div className="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <QuarterlyChart title="รายได้จากการขายและบริการ" unit={unit} periods={labels} values={results.map((r) => r.sales_revenue)} />
            <QuarterlyChart title="EBITDA" unit={unit} periods={labels} values={metrics.map((m) => m.ebitda)} />
            <QuarterlyChart title="กำไรสุทธิ" unit={unit} periods={labels} values={results.map((r) => r.net_profit)} />
            <QuarterlyChart title="อัตรากำไรขั้นต้น" unit="%" periods={labels} values={metrics.map((m) => m.grossMargin)} />
            <QuarterlyChart title="ROE (4 ไตรมาสล่าสุด)" unit="%" periods={labels} values={metrics.map((m) => m.roe)} />
            <QuarterlyChart title="กระแสเงินสดอิสระหลังจ่ายค่าเช่า" unit={unit} periods={labels} values={metrics.map((m) => m.freeCashFlowAfterLeases)} />
          </div>

          <FinancialTable
            id="income"
            unit={unit}
            title="กำไรขาดทุน"
            note="EBIT ธุรกิจหลัก = กำไรขั้นต้น + รายได้อื่น − SG&A ส่วน EBIT รวมกำไร/ขาดทุนอื่นและบริษัทร่วมด้วย"
            periods={periods}
            rows={[
              raw("รายได้จากการขายและบริการ", "sales_revenue", { strong: true }),
              raw("รายได้รวม", "total_revenue"),
              raw("ต้นทุนขายและบริการ", "cost_of_sales"),
              metric("กำไรขั้นต้น", "grossProfit", { strong: true }),
              raw("ค่าใช้จ่ายขายและบริหาร (SG&A)", "sga"),
              raw("รายได้อื่น (รวมดอกเบี้ยและปันผลรับ)", "other_income"),
              metric("EBIT ธุรกิจหลัก", "coreEbit", { strong: true }),
              raw("กำไร/ขาดทุนอื่นและอัตราแลกเปลี่ยน", "other_gains"),
              raw("ส่วนแบ่งกำไรบริษัทร่วม", "associates_profit"),
              metric("EBIT", "ebit", { strong: true }),
              raw("ค่าเสื่อมราคาและตัดจำหน่าย", "depreciation"),
              metric("EBITDA", "ebitda", { strong: true }),
              raw("ต้นทุนการเงิน (ดอกเบี้ย)", "finance_cost"),
              raw("กำไรก่อนภาษี", "profit_before_tax"),
              metric("ภาษีเงินได้", "tax"),
              raw("กำไรรวมทั้งกลุ่ม", "profit_total"),
              raw("กำไรสุทธิส่วนของบริษัทใหญ่", "net_profit", { strong: true }),
            ]}
          />

          <FinancialTable
            id="margins"
            unit={unit}
            title="อัตรากำไรและผลตอบแทน"
            note="ROE และ ROA ใช้กำไร 4 ไตรมาสล่าสุด หารด้วยยอดเฉลี่ยต้นงวดและปลายงวด"
            periods={periods}
            rows={[
              metric("อัตรากำไรขั้นต้น", "grossMargin", { format: "percent" }),
              metric("SG&A ต่อรายได้จากการขาย", "sgaToSales", { format: "percent" }),
              metric("EBITDA margin", "ebitdaMargin", { format: "percent" }),
              metric("EBIT margin", "ebitMargin", { format: "percent" }),
              metric("EBIT margin ธุรกิจหลัก", "coreEbitMargin", { format: "percent" }),
              metric("อัตรากำไรสุทธิ", "netMargin", { format: "percent" }),
              metric("ROE", "roe", { format: "percent", strong: true }),
              metric("ROA", "roa", { format: "percent", strong: true }),
            ]}
          />

          <FinancialTable
            id="assets"
            unit={unit}
            title="สินทรัพย์"
            note="MINT เปิดเผยค่าความนิยมแยกเฉพาะงบสิ้นปี ไตรมาสอื่นจึงแสดงเป็น –"
            periods={periods}
            rows={[
              raw("เงินสดและรายการเทียบเท่า", "cash"),
              raw("ลูกหนี้การค้าและลูกหนี้อื่น", "receivables"),
              raw("สินค้าคงเหลือ", "inventories"),
              metric("สินทรัพย์หมุนเวียนอื่น", "otherCurrentAssets"),
              raw("รวมสินทรัพย์หมุนเวียน", "current_assets", { strong: true }),
              raw("ที่ดิน อาคาร และอุปกรณ์", "ppe"),
              raw("สินทรัพย์สิทธิการใช้ (สัญญาเช่า)", "right_of_use"),
              raw("สินทรัพย์ไม่มีตัวตนรวมค่าความนิยม", "intangible_assets"),
              raw("· ค่าความนิยม", "goodwill"),
              metric("· สินทรัพย์ไม่มีตัวตนอื่น", "otherIntangibles"),
              metric("สินทรัพย์ไม่หมุนเวียนอื่น", "otherNonCurrentAssets"),
              metric("รวมสินทรัพย์ไม่หมุนเวียน", "nonCurrentAssets", { strong: true }),
              raw("รวมสินทรัพย์", "total_assets", { strong: true }),
              metric("ค่าความนิยมต่อสินทรัพย์รวม", "goodwillToAssets", { format: "percent" }),
            ]}
          />

          <FinancialTable
            id="liabilities"
            unit={unit}
            title="หนี้สินและส่วนของผู้ถือหุ้น"
            note="แสดงหนี้สินสองมุม: แบ่งตามกำหนดจ่าย และแบ่งตามการมีดอกเบี้ย"
            periods={periods}
            rows={[
              raw("เจ้าหนี้การค้าและเจ้าหนี้อื่น", "payables"),
              raw("รวมหนี้สินหมุนเวียน", "current_liabilities"),
              metric("หนี้สินไม่หมุนเวียน", "nonCurrentLiabilities"),
              raw("รวมหนี้สิน", "total_liabilities", { strong: true }),
              raw("เงินกู้และหุ้นกู้ ครบกำหนดใน 1 ปี", "short_term_debt"),
              raw("เงินกู้และหุ้นกู้ เกิน 1 ปี", "long_term_debt"),
              metric("รวมหนี้ที่มีดอกเบี้ย", "debt", { strong: true }),
              raw("หนี้สินตามสัญญาเช่า", "lease_liabilities"),
              metric("หนี้สินที่ไม่มีดอกเบี้ย", "nonInterestLiabilities"),
              metric("หนี้ที่มีดอกเบี้ยสุทธิจากเงินสด", "netDebt"),
              raw("กำไรสะสม", "retained_earnings"),
              raw("หุ้นกู้คล้ายทุน (อยู่ในส่วนผู้ถือหุ้น)", "perpetual_bonds"),
              raw("ส่วนของบริษัทใหญ่", "equity_owners", { strong: true }),
              metric("ส่วนได้เสียที่ไม่มีอำนาจควบคุม", "minorityInterest"),
              raw("รวมส่วนของผู้ถือหุ้น", "total_equity", { strong: true }),
              metric("ส่วนของผู้ถือหุ้นหักสินทรัพย์ไม่มีตัวตน", "tangibleEquity"),
            ]}
          />

          <FinancialTable
            id="ratios"
            unit={unit}
            title="ความแข็งแรงและเงินทุนหมุนเวียน"
            note="หน่วย: เท่า ยกเว้นแถวที่ระบุว่าวัน ซึ่งคิดจากยอดขายหรือต้นทุน 4 ไตรมาสล่าสุด"
            periods={periods}
            rows={[
              metric("D/E (หนี้สินรวม)", "debtToEquity", { format: "times", strong: true }),
              metric("D/E (เฉพาะหนี้มีดอกเบี้ย)", "interestBearingDebtToEquity", { format: "times" }),
              metric("D/E (หนี้มีดอกเบี้ย + สัญญาเช่า)", "debtAndLeasesToEquity", { format: "times" }),
              metric("Net D/E", "netDebtToEquity", { format: "times" }),
              metric("ความสามารถจ่ายดอกเบี้ย (EBIT ÷ ดอกเบี้ย)", "interestCoverage", { format: "times" }),
              metric("สภาพคล่อง (Current ratio)", "currentRatio", { format: "times" }),
              metric("ระยะเวลาเก็บหนี้ (วัน)", "receivableDays", { format: "days" }),
              metric("ระยะเวลาขายสินค้า (วัน)", "inventoryDays", { format: "days" }),
              metric("ระยะเวลาจ่ายเจ้าหนี้ (วัน)", "payableDays", { format: "days" }),
              metric("วงจรเงินสด (วัน)", "cashCycle", { format: "days", strong: true }),
            ]}
          />

          <FinancialTable
            id="cash-flow"
            unit={unit}
            title="กระแสเงินสด"
            note="กระแสเงินสดอิสระของ CPALL และ MINT ยังไม่หักดอกเบี้ยจ่าย เพราะบริษัทแสดงไว้ในกิจกรรมจัดหาเงิน ส่วน BDMS หักแล้ว"
            periods={periods}
            rows={[
              raw("เงินสดจากดำเนินงาน", "operating_cash_flow", { strong: true }),
              raw("Capex (ซื้อที่ดิน อาคาร อุปกรณ์)", "capex"),
              metric("กระแสเงินสดอิสระ", "freeCashFlow", { strong: true }),
              raw("เงินจ่ายค่าเช่าตามสัญญาเช่า", "lease_payments"),
              metric("กระแสเงินสดอิสระหลังจ่ายค่าเช่า", "freeCashFlowAfterLeases", { strong: true }),
              raw("เงินสดจากการลงทุน", "investing_cash_flow"),
              raw("เงินสดจากการจัดหาเงิน", "financing_cash_flow"),
              raw("เงินปันผลที่จ่ายผู้ถือหุ้นบริษัทใหญ่", "dividends_paid"),
              raw("ดอกเบี้ยหุ้นกู้คล้ายทุนที่จ่าย", "perpetual_interest"),
            ]}
          />

          <FinancialTable
            id="per-share"
            unit={unit}
            title="ข้อมูลต่อหุ้น (บาท)"
            note="มูลค่าทางบัญชีต่อหุ้นหักหุ้นกู้คล้ายทุนออกแล้ว"
            periods={periods}
            rows={[
              raw("กำไรต่อหุ้น (EPS)", "eps", { format: "baht" }),
              metric("EPS 4 ไตรมาสล่าสุด", "epsTtm", { format: "baht", strong: true }),
              metric("มูลค่าทางบัญชีต่อหุ้น (BVPS)", "bookValuePerShare", { format: "baht", strong: true }),
              raw("จำนวนหุ้นหักหุ้นซื้อคืน (ล้านหุ้น)", "shares_outstanding", { format: "shares" }),
            ]}
          />

          <section id="dividends" className="mt-10 scroll-mt-4">
            <h2 className="text-xl font-semibold">เงินปันผล (บาทต่อหุ้น)</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              นับตามปีของกำไรที่นำมาจ่าย ปีล่าสุดอาจมีเฉพาะปันผลระหว่างกาล
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full max-w-xl text-right text-sm tabular-nums">
                <caption className="sr-only">เงินปันผลรายปีของ {company.symbol}</caption>
                <thead>
                  <tr className="border-b border-zinc-300 dark:border-zinc-700">
                    <th scope="col" className="py-2 text-left">กำไรปี</th>
                    <th scope="col">ปันผลต่อหุ้น</th>
                    <th scope="col">EPS ทั้งปี</th>
                    <th scope="col">อัตราการจ่าย</th>
                  </tr>
                </thead>
                <tbody>
                  {dividendYears.map((item) => (
                    <tr key={item.year} className="border-b border-zinc-200 dark:border-zinc-800">
                      <th scope="row" className="py-1.5 text-left font-normal">{item.year}</th>
                      <td>{baht.format(item.dividend)}</td>
                      <td>{item.eps === null ? "–" : baht.format(item.eps)}</td>
                      <td>{item.payout === null ? "–" : `${item.payout.toFixed(0)}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <footer className="mt-10 text-sm text-zinc-600 dark:text-zinc-400">
        ที่มา: งบการเงินรวมและประกาศเงินปันผลที่บริษัทเปิดเผยผ่านตลาดหลักทรัพย์ฯ · ไตรมาส 4 =
        ทั้งปีลบสามไตรมาสแรก · ทำเพื่อการเรียนรู้ ไม่ใช่คำแนะนำการลงทุน
      </footer>
    </main>
  );
}
