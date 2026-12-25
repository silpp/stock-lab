import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DIVIDENDS, QUARTERLY, parseCsv } from "../../scripts/financial-data.mjs";
import { getChange } from "./change";
import { groupCharts, getRest, PRESETS, removeChart } from "./chart-groups";
import type { Dividend, QuarterlyResult } from "./financials";
import { getPeriods, type Mode } from "./periods";
import { parsePrices } from "./prices";
import { ITEMS } from "./statements";

type WithCompany<T> = T & { company_id: number };
const quarterly = parseCsv(
  readFileSync(QUARTERLY.file, "utf8"), QUARTERLY,
) as unknown as WithCompany<QuarterlyResult>[];
const dividends = parseCsv(
  readFileSync(DIVIDENDS.file, "utf8"), DIVIDENDS,
) as unknown as WithCompany<Dividend>[];

const ids = [...new Set(quarterly.map((row) => row.company_id))];
const load = (id: number, mode: Mode) =>
  getPeriods(
    quarterly.filter((row) => row.company_id === id),
    dividends.filter((row) => row.company_id === id),
    [{ fiscal_year: 2025, quarter: 4, close: 43.5 }],
    mode,
  );
const find = (id: number, mode: Mode, label: string) =>
  load(id, mode).find((period) => period.label === label)!;

describe("งวดเวลา", () => {
  it("รายปีรวม 4 ไตรมาส และแสดงเฉพาะปีที่จบแล้ว", () => {
    const years = load(1, "y");
    expect(years[0].label).toBe("2017");
    expect(find(1, "y", "2025").values.net_profit! / 1e6).toBeCloseTo(28_206, 0);
    expect(years.every((period) => period.quarter === 4)).toBe(true);
  });

  it("TTM ของไตรมาส 4 เท่ากับรายปี", () => {
    expect(find(1, "ttm", "4Q25").values.net_profit).toBe(find(1, "y", "2025").values.net_profit);
  });

  it("TTM ที่ยังไม่ครบ 4 ไตรมาส ได้ null ไม่ใช่ศูนย์", () => {
    expect(find(1, "ttm", "3Q17").values.net_profit).toBeNull();
    expect(find(1, "ttm", "3Q17").values.total_assets).toBeGreaterThan(0);
  });

  it("งบดุลใช้ยอด ณ สิ้นงวด ไม่บวกกัน", () => {
    expect(find(1, "ttm", "3Q26").values.total_assets).toBe(
      find(1, "q", "3Q26").values.total_assets,
    );
  });

  it("มีราคาจึงคำนวณ P/E ได้ ไม่มีราคาได้ null", () => {
    expect(find(1, "q", "4Q25").values.pe).toBeCloseTo(14.0, 1);
    expect(find(1, "q", "3Q26").values.pe).toBeNull();
  });
});

describe("รายการในงบ", () => {
  it("ทุกรายการมีค่าอยู่จริง ไม่พิมพ์ชื่อผิด", () => {
    const { values } = find(1, "q", "3Q26");
    for (const item of ITEMS.values()) expect(values, item.id).toHaveProperty(item.key);
  });

  it("รายการย่อยบวกกันเท่ากับหัวข้อใหญ่ ทุกหุ้นทุกงวด (ต่างได้ไม่เกินพันบาทจากการปัดเศษ)", () => {
    for (const id of ids)
      for (const mode of ["q", "ttm", "y"] as const)
        for (const { label, values } of load(id, mode))
          for (const parent of ITEMS.values()) {
            const parts = parent.children.map((child) => ITEMS.get(child)!);
            const numbers = parts.map((p) => values[p.key]);
            const total = values[parent.key];
            if (parts.length === 0 || total === null || numbers.includes(null)) continue;
            const sum = parts.reduce((a, p) => a + (p.minus ? -1 : 1) * values[p.key]!, 0);
            const place = `${id} ${label} ${parent.id}`;
            expect(Math.abs(sum - total), place).toBeLessThanOrEqual(1000);
          }
  });
});

describe("เงินปันผล", () => {
  it("นับในไตรมาสที่จ่ายเงิน", () => {
    const period = find(1, "q", "2Q26");
    expect(period.values.dividendPerShare).toBe(1.65);
    expect(period.payments[0].payment_date).toBe("2026-05-22");
    expect(find(1, "q", "1Q26").values.dividendPerShare).toBe(0);
  });

  it("รายปีรวมทุกครั้งที่จ่ายในปีนั้น", () => {
    expect(find(3, "y", "2025").values.dividendPerShare).toBeCloseTo(0.75, 5);
  });

  it("ก่อนปี 2021 ไม่มีข้อมูล ไม่ใช่ศูนย์", () => {
    expect(find(1, "q", "4Q20").values.dividendPerShare).toBeNull();
  });
});

describe("จัดกลุ่มกราฟ", () => {
  const show = (picked: string[]) =>
    groupCharts(picked).map((g) => [g.item.id, ...g.parts.map((p) => p.item.key)].join(" > "));

  it("ติ๊กหัวข้อใหญ่อย่างเดียว ได้ยอดรวม", () => {
    expect(show(["expenses"])).toEqual(["expenses"]);
  });
  it("ติ๊กย่อยด้วย ย่อยเข้าไปอยู่ในกราฟเดียวกัน", () => {
    expect(show(["expenses", "expenses/sga"])).toEqual(["expenses > sga"]);
  });
  it("ติ๊กย่อยอย่างเดียว ได้กราฟแยก", () => {
    expect(show(["expenses/sga"])).toEqual(["expenses/sga"]);
  });
  it("รายการข้ามชั้นไปอยู่กับหัวข้อที่ใกล้ที่สุด", () => {
    expect(show(["total_assets", "total_assets/cash"])).toEqual(["total_assets > cash"]);
    expect(show(["total_assets", "total_assets/cash", "total_assets/current_assets"])).toEqual([
      "total_assets > current_assets",
      "total_assets/current_assets > cash",
    ]);
  });
  it("รายการเดียวกันที่ติ๊กสองแถว แสดงกราฟเดียว และเอาออกพร้อมกัน", () => {
    const picked = ["ebit", "ebitda/ebit"];
    expect(show(picked)).toEqual(["ebit"]);
    expect(removeChart(picked, groupCharts(picked)[0])).toEqual([]);
  });
  it("ส่วนที่เหลือทำให้ยอดเท่ากับหัวข้อใหญ่", () => {
    const [group] = groupCharts(["expenses", "expenses/cost_of_sales"]);
    const period = find(1, "q", "3Q26");
    expect(getRest(group, period)! + period.values.cost_of_sales!).toBe(period.values.expenses);
  });
  it("ชุดกราฟสำเร็จรูปใช้ id ที่มีอยู่จริง", () => {
    for (const id of Object.values(PRESETS).flat()) expect(ITEMS.has(id), id).toBe(true);
  });
});

describe("getChange", () => {
  it("เงินบอกเป็น % อัตราส่วนบอกเป็นส่วนต่าง", () => {
    expect(getChange(110, 100, "money").value).toBeCloseTo(10);
    expect(getChange(12, 10, "percent").value).toBe(2);
  });
  it("ฐานติดลบบอกเป็นคำ", () => {
    expect(getChange(5, -10, "money")).toMatchObject({ value: null, words: "พลิกเป็นบวก" });
    expect(getChange(-5, -10, "money").words).toBe("ติดลบน้อยลง");
  });
});

describe("ไฟล์ราคา", () => {
  it("อ่านเฉพาะหุ้นที่ company_id ตรง", () => {
    const text = "company_id,fiscal_year,quarter,close\n1,2025,4,43.5\n2,2025,4,24.3\n";
    expect(parsePrices(text, 2)).toEqual([{ fiscal_year: 2025, quarter: 4, close: 24.3 }]);
  });
  it("หัวตารางไม่ตรง ต้องแจ้งเตือน ไม่ใช่ปล่อยให้ราคาหาย", () => {
    expect(() => parsePrices("symbol,fiscal_year,quarter,close\nMINT,2025,4,24.3", 2)).toThrow();
  });
});
