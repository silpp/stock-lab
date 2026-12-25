import type { Dividend, QuarterlyResult } from "@/lib/financials";
import { formatDate, formatNumber } from "@/lib/format";
import { getDividendYears } from "@/lib/metrics";

/** ประวัติการจ่ายทุกครั้ง และสรุปตามปีของกำไร */
export function DividendTables({ dividends, results }: { dividends: Dividend[]; results: QuarterlyResult[] }) {
  const payments = [...dividends].sort((a, b) => b.payment_date.localeCompare(a.payment_date));
  const years = getDividendYears(dividends, results).reverse();
  const quarterOf = (date: string) =>
    `${Math.ceil(Number(date.slice(5, 7)) / 3)}Q${date.slice(2, 4)}`;

  return (
    <div className="two-tables">
      <div>
        <h3>จ่ายเมื่อไหร่ ครั้งละเท่าไหร่</h3>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">วันที่จ่าย</th><th scope="col">ไตรมาส</th><th scope="col">บาทต่อหุ้น</th>
                <th scope="col">วันขึ้น XD</th><th scope="col">จากกำไรงวดสิ้นสุด</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.ex_date}>
                  <td>{formatDate(p.payment_date)}</td>
                  <td>{quarterOf(p.payment_date)}</td>
                  <td><b>{formatNumber(p.dividend_per_share, 2)}</b></td>
                  <td>{formatDate(p.ex_date)}</td>
                  <td>{formatDate(p.profit_period_end)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div>
        <h3>สรุปตามปีของกำไรที่นำมาจ่าย</h3>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">กำไรปี</th><th scope="col">ปันผลรวม (บาท)</th>
                <th scope="col">EPS ทั้งปี</th><th scope="col">อัตราการจ่าย</th>
              </tr>
            </thead>
            <tbody>
              {years.map((item) => (
                <tr key={item.year}>
                  <td>{item.year}{item.payout === null && " (ยังไม่ครบปี)"}</td>
                  <td>{formatNumber(item.dividend, 2)}</td>
                  <td>{item.eps === null ? "–" : formatNumber(item.eps, 2)}</td>
                  <td>{item.payout === null ? "–" : `${formatNumber(item.payout)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
