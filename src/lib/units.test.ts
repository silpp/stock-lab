import { describe, expect, it } from "vitest";
import { MILLION, THOUSAND, pickUnit } from "./units";

describe("pickUnit", () => {
  it("บริษัทใหญ่แสดงเป็นล้านบาท", () => {
    expect(pickUnit([252_925_429_000, null], 1_000_000_000)).toBe(MILLION);
  });

  it("บริษัทเล็กแสดงเป็นพันบาท", () => {
    expect(pickUnit([85_400_000, 91_250_000], 1_000_000_000)).toBe(THOUSAND);
  });

  it("ขาดทุนใช้ขนาดของตัวเลข ไม่สนเครื่องหมาย", () => {
    expect(pickUnit([-13_166_507_779], 100_000_000)).toBe(MILLION);
  });
});
