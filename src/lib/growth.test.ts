import { describe, expect, it } from "vitest";
import { growthPercent } from "./growth";

describe("growthPercent", () => {
  it("คำนวณกำไรที่เพิ่มขึ้น", () => {
    expect(growthPercent(120, 100)).toBeCloseTo(20);
  });

  it("คืน null เมื่อปีก่อนขาดทุน", () => {
    expect(growthPercent(4286.4, -13166.5)).toBeNull();
  });

  it("คืน null เมื่อไม่มีข้อมูลปีก่อน", () => {
    expect(growthPercent(100, undefined)).toBeNull();
  });
});
