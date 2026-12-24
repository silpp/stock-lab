import type { Unit } from "@/lib/units";

type Format = "money" | "percent" | "times" | "baht" | "days" | "shares";

export type TableRow = {
  label: string;
  values: (number | null)[];
  format?: Format;
  strong?: boolean;
};

const formatter = (digits: number) =>
  new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: "negative", // ไม่แสดง -0
  });
const whole = formatter(0);
const one = formatter(1);
const two = formatter(2);

function show(value: number | null, format: Format, unit: Unit) {
  if (value === null) return "–";
  if (format === "percent") return `${one.format(value)}%`;
  if (format === "times") return two.format(value);
  if (format === "baht") return two.format(value);
  if (format === "days") return whole.format(value);
  if (format === "shares") return whole.format(value / 1_000_000);
  return whole.format(value / unit.divisor);
}

/** ตารางแบบงบการเงิน: รายการอยู่แนวตั้ง ไตรมาสอยู่แนวนอน */
export function FinancialTable({
  id,
  title,
  note,
  unit,
  periods,
  rows,
}: {
  id: string;
  title: string;
  note?: string;
  unit: Unit;
  periods: string[];
  rows: TableRow[];
}) {
  return (
    <section id={id} className="mt-10 scroll-mt-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {note && <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{note}</p>}
      <div className="mt-3 overflow-x-auto">
        <table className="text-right text-sm whitespace-nowrap tabular-nums">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b border-zinc-300 dark:border-zinc-700">
              <th scope="col" className="sticky left-0 bg-background py-2 pr-4 text-left">
                รายการ
              </th>
              {periods.map((period) => (
                <th key={period} scope="col" className="px-3">{period}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.label}
                className={`border-b border-zinc-200 dark:border-zinc-800 ${row.strong ? "font-semibold" : ""}`}
              >
                <th
                  scope="row"
                  className={`sticky left-0 bg-background py-1.5 pr-4 text-left ${row.strong ? "" : "font-normal"}`}
                >
                  {row.label}
                </th>
                {row.values.map((value, i) => (
                  <td key={periods[i]} className="px-3">{show(value, row.format ?? "money", unit)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
