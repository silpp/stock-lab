"use client";

import { memo, type ReactNode } from "react";
import { getChange } from "@/lib/change";
import { formatSigned, unitLabel } from "@/lib/format";
import { periodsPerYear, type Mode, type Period } from "@/lib/periods";
import { SECTION_ITEMS, type Item, type Section } from "@/lib/statements";
import type { Unit } from "@/lib/units";
import { ChangeText } from "./change-text";

type Props = {
  section: Section;
  periods: Period[];
  from: number;
  /** งวดที่ไฮไลต์ นับจาก from, null = ไม่ไฮไลต์ */
  highlight: number | null;
  mode: Mode;
  yoy: boolean;
  unit: Unit;
  picked: string[];
  hidden: boolean;
  hasPrices: boolean;
  onToggle: (id: string) => void;
  onHide: (id: string) => void;
  onPin: (index: number) => void;
  children?: ReactNode;
};

/** งบหนึ่งหมวด: ตารางตัวเลขพร้อมช่องติ๊ก ถ้าซ่อนตารางจะเหลือเฉพาะช่องติ๊ก */
export const StatementSection = memo(function StatementSection({
  section, periods, from, highlight, mode, yoy, unit, picked, hidden, hasPrices,
  onToggle, onHide, onPin, children,
}: Props) {
  const items = SECTION_ITEMS[section.id].filter((item) => hasPrices || !item.needsPrice);
  // ตารางเรียงใหม่ไปเก่า
  const columns = periods.slice(from).map((_, i) => i).reverse();
  const yearEdge = (i: number) =>
    mode !== "y" && periods[from + i].quarter === 4 && i !== columns[0] ? "year-edge" : "";

  const checkbox = (item: Item) => (
    <label className={item.bold ? "strong" : ""} style={{ paddingInlineStart: 12 + item.level * 20 }}>
      <input type="checkbox" checked={picked.includes(item.id)} onChange={() => onToggle(item.id)} />
      <span>
        {item.name}
        {!section.statement && ` (${unitLabel(item.kind, unit)})`}
      </span>
    </label>
  );

  return (
    <section id={section.id} className="statement">
      <div className="heading">
        <h2>{section.title} {section.statement && <small>{unit.label}</small>}</h2>
        <button className="btn small" aria-expanded={!hidden} onClick={() => onHide(section.id)}>
          {hidden ? "แสดงตาราง" : "ซ่อนตาราง"}
        </button>
      </div>

      {hidden ? (
        <div className="picks">{items.map((item) => <div key={item.id}>{checkbox(item)}</div>)}</div>
      ) : (
        <>
          <p className="note">
            {section.note}
            {yoy && " · ตารางกำลังแสดงการเปลี่ยนแปลงจากปีก่อน"}
          </p>
          <div className="scroll">
            <table>
              <colgroup>
                <col />
                {columns.map((i) => <col key={i} className={i === highlight ? "active" : ""} />)}
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">รายการ</th>
                  {columns.map((i) => (
                    <th key={i} scope="col" className={yearEdge(i)}>
                      <button onClick={() => onPin(i)}>{periods[from + i].label}</button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className={[
                      item.bold && "strong",
                      section.statement && item.level === 0 && "top",
                      picked.includes(item.id) && "picked",
                    ].filter(Boolean).join(" ")}
                  >
                    <th scope="row">{checkbox(item)}</th>
                    {columns.map((i) => {
                      const value = periods[from + i].values[item.key];
                      const before = periods[from + i - periodsPerYear(mode)]?.values[item.key];
                      const negative = value !== null && value < 0 && !item.minus;
                      return (
                        <td key={i} className={yearEdge(i)}>
                          {yoy && item.key !== "price" ? (
                            <ChangeText change={getChange(value, before, item.kind)} kind={item.kind} />
                          ) : (
                            <span className={negative ? "down" : ""}>
                              {formatSigned(value, item.kind, unit, item.minus)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {children}
        </>
      )}
    </section>
  );
});
