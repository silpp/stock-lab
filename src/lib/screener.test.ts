import { expect, it } from "vitest";
import { METRICS, passes } from "./screener";

const stock = { symbol: "TEST", values: { roe: 15, pe: null } };

it("ค่าเท่ากับเกณฑ์ถือว่าผ่าน", () => {
  expect(passes(stock, { metric: "roe", operator: ">=", value: 15 })).toBe(true);
  expect(passes(stock, { metric: "roe", operator: "<=", value: 14.9 })).toBe(false);
});

it("ไม่มีข้อมูลถือว่าไม่ผ่าน", () => {
  expect(passes(stock, { metric: "pe", operator: "<=", value: 100 })).toBe(false);
});

it("ชื่อตัวชี้วัดไม่ซ้ำกัน", () => {
  expect(new Set(METRICS.map((m) => m.key)).size).toBe(METRICS.length);
});
