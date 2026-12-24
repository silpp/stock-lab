import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  COMPANIES,
  DIVIDENDS,
  QUARTERLY,
  parseCsv,
  validateCompanies,
  validateDividends,
  validateQuarterly,
} from "./financial-data.mjs";

const companies = parseCsv(readFileSync(COMPANIES.file, "utf8"), COMPANIES);
const readQuarterly = () => parseCsv(readFileSync(QUARTERLY.file, "utf8"), QUARTERLY);

describe("ไฟล์ข้อมูลจริง", () => {
  it("รายชื่อบริษัทผ่านการตรวจทุกข้อ", () => {
    expect(validateCompanies(companies)).toEqual([]);
  });

  it("งบรายไตรมาสผ่านการตรวจทุกข้อ", () => {
    expect(validateQuarterly(readQuarterly(), companies)).toEqual([]);
  });

  it("เงินปันผลผ่านการตรวจทุกข้อ", () => {
    const rows = parseCsv(readFileSync(DIVIDENDS.file, "utf8"), DIVIDENDS);
    expect(validateDividends(rows, companies)).toEqual([]);
  });
});

describe("ชื่อหุ้น", () => {
  const withSymbol = (symbol: string) => [{ ...companies[0], symbol }];

  it("มีตัวเลขได้", () => {
    expect(validateCompanies(withSymbol("PR9"))).toEqual([]);
  });

  it("ใช้ตัวพิมพ์เล็กไม่ได้", () => {
    expect(validateCompanies(withSymbol("pr9"))[0]).toContain("ชื่อหุ้นไม่ถูกต้อง");
  });
});

describe("ตัวตรวจจับข้อผิดพลาดได้", () => {
  it("ไม่มี company_id นี้ในรายชื่อบริษัท", () => {
    const [row] = readQuarterly();
    const wrong = { ...row, company_id: 999 };
    expect(validateQuarterly([wrong], companies)[0]).toContain("ไม่มีเลขนี้");
  });

  it("งบดุลไม่ลงตัว", () => {
    const [row] = readQuarterly();
    const wrong = { ...row, total_equity: 1 };
    expect(validateQuarterly([wrong], companies)[0]).toContain("งบดุลไม่ลงตัว");
  });

  it("งบกำไรขาดทุนไม่ลงตัว เมื่อหยิบต้นทุนมาไม่ครบ", () => {
    const [row] = readQuarterly();
    const wrong = { ...row, cost_of_sales: row.cost_of_sales - 500_000_000 };
    expect(validateQuarterly([wrong], companies)[0]).toContain("งบกำไรขาดทุนไม่ลงตัว");
  });

  it("ใส่เป็นล้านบาทแทนบาท", () => {
    const [first, second] = readQuarterly();
    const wrong = {
      ...second,
      total_assets: Math.round(second.total_assets / 1_000_000),
    };
    expect(validateQuarterly([first, wrong], companies).join()).toContain("ผิดหน่วย");
  });

  it("ใส่ทศนิยมในช่องจำนวนเงิน", () => {
    const [row] = readQuarterly();
    const wrong = { ...row, capex: 2926.3 };
    expect(validateQuarterly([wrong], companies)[0]).toContain("จำนวนเต็ม");
  });

  it("ไตรมาสขาดหาย", () => {
    const [first, , third] = readQuarterly();
    expect(validateQuarterly([first, third], companies)[0]).toContain("ไม่ต่อเนื่อง");
  });

  it("ใส่ลูกน้ำในตัวเลข ทำให้จำนวนช่องเกิน", () => {
    const text = `${DIVIDENDS.columns.join(",")}\n2,2026-05-05,2026-05-22,2025-12-31,1,000`;
    expect(() => parseCsv(text, DIVIDENDS)).toThrow("ช่อง");
  });
});
