import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DIVIDENDS, QUARTERLY, parseCsv } from "../../scripts/financial-data.mjs";
import type { Dividend, QuarterlyResult } from "./financials";
import { getDividendYears, getMetrics } from "./metrics";

type WithCompany<T> = T & { company_id: number };

const CPALL = 1;
const MINT = 2;

const quarterly = parseCsv(
  readFileSync(QUARTERLY.file, "utf8"),
  QUARTERLY,
) as unknown as WithCompany<QuarterlyResult>[];
const dividends = parseCsv(
  readFileSync(DIVIDENDS.file, "utf8"),
  DIVIDENDS,
) as unknown as WithCompany<Dividend>[];

const cpall = quarterly.filter((row) => row.company_id === CPALL);
const at = (year: number, quarter: number) =>
  cpall.findIndex((row) => row.fiscal_year === year && row.quarter === quarter);

describe("getMetrics (CPALL 3Q25)", () => {
  const metrics = getMetrics(cpall, at(2025, 3));

  it("คำนวณอัตรากำไร", () => {
    expect(metrics.grossMargin).toBeCloseTo(22.8, 1);
    expect(metrics.ebitMargin).toBeCloseTo(5.1, 1);
    expect(metrics.netMargin).toBeCloseTo(2.6, 1);
  });

  it("EBITDA = กำไรก่อนภาษี + ต้นทุนการเงิน + ค่าเสื่อม", () => {
    expect(metrics.ebitda).toBe(8_870_027_000 + 3_591_742_000 + 9_548_781_000);
  });

  it("หนี้มีดอกเบี้ย + สัญญาเช่า + หนี้ไม่มีดอกเบี้ย = หนี้สินรวม", () => {
    expect(metrics.debtAndLeases! + metrics.nonInterestLiabilities!).toBe(622_087_775_000);
  });
});

describe("getMetrics (MINT 3Q24)", () => {
  const mint = quarterly.filter((row) => row.company_id === MINT);
  const index = mint.findIndex((row) => row.fiscal_year === 2024 && row.quarter === 3);
  const metrics = getMetrics(mint, index);

  it("EBIT ธุรกิจหลัก + กำไรขาดทุนอื่น + บริษัทร่วม = EBIT", () => {
    const { other_gains: gains, associates_profit: associates } = mint[index];
    expect(gains).toBe(-2_959_606_000);
    expect(metrics.coreEbit! + gains! + associates!).toBe(metrics.ebit);
  });

  it("ไตรมาสที่ไม่เปิดเผยค่าความนิยม แสดงว่าไม่มีข้อมูล", () => {
    expect(metrics.goodwillToAssets).toBeNull();
    expect(metrics.tangibleEquity).not.toBeNull();
  });
});

describe("ข้อมูลไม่พอ", () => {
  it("ROE เป็น null เมื่อยังไม่มีข้อมูลปีก่อน", () => {
    expect(getMetrics(cpall, 0).roe).toBeNull();
  });

  it("ค่าที่หายไปทำให้ผลเป็น null ไม่ใช่ศูนย์", () => {
    const missing = { ...cpall[0], cost_of_sales: null };
    expect(getMetrics([missing], 0).grossMargin).toBeNull();
  });
});

describe("getDividendYears (CPALL)", () => {
  it("คำนวณอัตราการจ่ายปันผลปี 2025", () => {
    const years = getDividendYears(
      dividends.filter((row) => row.company_id === CPALL),
      cpall,
    );
    const year2025 = years.find((item) => item.year === 2025);
    expect(year2025?.dividend).toBe(1.65);
    expect(year2025?.payout).toBeCloseTo((1.65 / 3.1) * 100, 1);
  });
});
