"use client";

import { memo, useState, type PointerEvent } from "react";
import { getChange } from "@/lib/change";
import { getRest, type ChartGroup } from "@/lib/chart-groups";
import { formatDate, formatNumber, formatSigned, formatValue, unitLabel } from "@/lib/format";
import { DIVIDENDS_SINCE, periodsPerYear, type Mode, type Period } from "@/lib/periods";
import { ITEMS } from "@/lib/statements";
import type { Unit } from "@/lib/units";
import { ChangeText } from "./change-text";
import { ChartHighlight, getLayout, MetricChart, type ChartStyle } from "./metric-chart";

/** ตำแหน่งเมาส์และงวดที่ชี้อยู่ */
export type Pointer = { group: ChartGroup; index: number; x: number; y: number };

type Props = {
  group: ChartGroup;
  periods: Period[];
  from: number;
  /** งวดที่แสดงตัวเลขบนหัวกราฟ นับจาก from */
  active: number;
  highlighted: boolean;
  mode: Mode;
  yoy: boolean;
  asLine: boolean;
  showPrice: boolean;
  unit: Unit;
  width: number;
  picked: string[];
  onPoint: (pointer: Pointer | null) => void;
  onPin: (index: number) => void;
  onToggle: (id: string) => void;
  onRemove: (group: ChartGroup) => void;
  onStyle: (id: string) => void;
};

export const ChartCard = memo(function ChartCard({
  group, periods, from, active, highlighted, mode, yoy, asLine, showPrice, unit, width, picked,
  onPoint, onPin, onToggle, onRemove, onStyle,
}: Props) {
  const [choosing, setChoosing] = useState(false);
  const { item, parts } = group;
  const shown = periods.slice(from);
  const period = shown[active];
  const before = periods[from + active - periodsPerYear(mode)];
  const change = (key: string) => getChange(period.values[key], before?.values[key], item.kind);
  // %YoY นำมาซ้อนกันไม่ได้ จึงใช้เส้น
  const style: ChartStyle = parts.length === 0 ? "single" : asLine || yoy ? "line" : "stack";
  const hasPrice =
    showPrice && item.key !== "price" && shown.some((p) => p.values.price !== null);
  const rest = getRest(group, period);

  const indexAt = (event: PointerEvent<HTMLElement>) => {
    const { left, slot } = getLayout(width, shown.length, hasPrice);
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const index = Math.floor((x - left) / slot);
    return index >= 0 && index < shown.length ? index : null;
  };
  const point = (event: PointerEvent<HTMLElement>) => {
    const index = indexAt(event);
    onPoint(index === null ? null : { group, index, x: event.clientX, y: event.clientY });
  };

  return (
    <article className="card chart">
      <header>
        <h3>
          {item.name}{" "}
          <small>
            {yoy && item.key !== "price"
              ? ["percent", "times", "days"].includes(item.kind)
                ? `เปลี่ยนจากปีก่อน (${item.kind === "percent" ? "จุด" : unitLabel(item.kind, unit)})`
                : "%YoY"
              : unitLabel(item.kind, unit)}
          </small>
        </h3>
        <button className="close" onClick={() => onRemove(group)} aria-label={`เอากราฟ${item.name}ออก`}>
          ×
        </button>
      </header>

      <div className="readout">
        <span>
          {period.label} <b>{formatValue(period.values[item.key], item.kind, unit)}</b>{" "}
          <ChangeText change={change(item.key)} kind={item.kind} />
          {change(item.key).value !== null && " YoY"}
        </span>
        <span className="tools">
          {item.children.length > 0 && (
            <button className="btn small" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
              รายการย่อย ▾
            </button>
          )}
          {parts.length > 0 && !yoy && (
            <span className="segment small" role="group" aria-label="รูปแบบกราฟ">
              <button aria-pressed={!asLine} onClick={() => asLine && onStyle(item.id)}>แท่งซ้อน</button>
              <button aria-pressed={asLine} onClick={() => !asLine && onStyle(item.id)}>เส้น</button>
            </span>
          )}
        </span>
      </div>

      <div
        className="plot"
        onPointerMove={(event) => event.pointerType !== "touch" && point(event)}
        onPointerLeave={() => onPoint(null)}
        onPointerUp={(event) => {
          const index = indexAt(event);
          if (index === null) return;
          onPin(index);
          point(event);
        }}
      >
        <MetricChart {...{ group, periods, from, mode, yoy, style, showPrice, unit, width }} />
        {highlighted && (
          <ChartHighlight index={active} count={shown.length} width={width} hasPrice={hasPrice} />
        )}
      </div>

      <div className="legend">
        {parts.map((part) => (
          <span key={part.item.id}>
            <i style={{ background: part.color }} />
            {part.item.name}{" "}
            <b>{formatSigned(period.values[part.item.key], item.kind, unit, part.sign < 0)}</b>{" "}
            {yoy && <ChangeText change={change(part.item.key)} kind={item.kind} />}
          </span>
        ))}
        {style === "stack" && rest !== null && rest !== 0 && (
          <span>
            <i style={{ background: "var(--gray)" }} />
            ส่วนที่เหลือ <b>{formatValue(rest, item.kind, unit)}</b>
          </span>
        )}
        {style === "line" && (
          <span><i style={{ background: "var(--ink)" }} />ยอดรวม</span>
        )}
        {item.key === "dividendPerShare" &&
          (period.payments.length > 0
            ? period.payments.map((p) => (
                <span key={p.ex_date}>
                  จ่าย {formatDate(p.payment_date)} <b>{formatNumber(p.dividend_per_share, 2)} บาท</b>
                </span>
              ))
            : period.year < DIVIDENDS_SINCE
              ? `ไม่มีข้อมูลก่อนปี ${DIVIDENDS_SINCE}`
              : `ไม่มีการจ่ายปันผลใน ${period.label}`)}
      </div>

      {choosing && (
        <div className="choices">
          {item.children.map((id) => (
            <label key={id}>
              <input type="checkbox" checked={picked.includes(id)} onChange={() => onToggle(id)} />
              {ITEMS.get(id)!.name}
            </label>
          ))}
        </div>
      )}
    </article>
  );
});

/** กล่องรายละเอียดข้างเมาส์ */
export function ChartTooltip({
  pointer, periods, from, mode, unit,
}: { pointer: Pointer; periods: Period[]; from: number; mode: Mode; unit: Unit }) {
  const { group: { item, parts }, index, x, y } = pointer;
  const period = periods[from + index];
  if (!period) return null;
  const before = periods[from + index - periodsPerYear(mode)];
  const previous = periods[from + index - 1];
  const isRatio = ["percent", "times", "days"].includes(item.kind);
  const compareQuarter = mode === "q" && !isRatio && item.key !== "dividendPerShare";
  const change = (key: string) => getChange(period.values[key], before?.values[key], item.kind);

  return (
    <div
      className="tooltip"
      role="status"
      style={{
        left: `min(${x + 16}px, 100vw - 340px)`,
        top: y + 14,
        transform: y > window.innerHeight * 0.55 ? "translateY(calc(-100% - 28px))" : undefined,
      }}
    >
      <strong>{item.name}</strong>
      <div className="muted">
        {mode === "y" ? `ปี ${period.label}` : period.label}
        {mode === "ttm" && " · 4 ไตรมาสล่าสุด"}
      </div>
      <dl>
        <dt>ค่า</dt>
        <dd>
          <b>{formatValue(period.values[item.key], item.kind, unit)}</b>{" "}
          {item.kind !== "percent" && unitLabel(item.kind, unit)}
        </dd>
        <dt>เทียบปีก่อน (YoY)</dt>
        <dd><b><ChangeText change={change(item.key)} kind={item.kind} /></b></dd>
        {before && before.values[item.key] !== null && (
          <>
            <dt>{before.label}</dt>
            <dd>{formatValue(before.values[item.key], item.kind, unit)}</dd>
          </>
        )}
        {compareQuarter && (
          <>
            <dt>เทียบไตรมาสก่อน</dt>
            <dd>
              <ChangeText
                change={getChange(period.values[item.key], previous?.values[item.key], item.kind)}
                kind={item.kind}
              />
            </dd>
          </>
        )}
        {period.values.price !== null && item.key !== "price" && (
          <>
            <dt>ราคาปิดสิ้นงวด</dt>
            <dd>{formatNumber(period.values.price, 2)} บาท</dd>
          </>
        )}
        {parts.map((part) => (
          <div className="pair" key={part.item.id}>
            <dt><i style={{ background: part.color }} />{part.item.name}</dt>
            <dd>
              <b>{formatSigned(period.values[part.item.key], item.kind, unit, part.sign < 0)}</b>{" "}
              <ChangeText change={change(part.item.key)} kind={item.kind} />
            </dd>
          </div>
        ))}
        {item.key === "dividendPerShare" &&
          period.payments.map((p) => (
            <div className="pair" key={p.ex_date}>
              <dt>จ่าย {formatDate(p.payment_date)}<br />XD {formatDate(p.ex_date)}</dt>
              <dd><b>{formatNumber(p.dividend_per_share, 2)}</b> บาท</dd>
            </div>
          ))}
      </dl>
    </div>
  );
}
