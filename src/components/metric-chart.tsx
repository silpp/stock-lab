"use client";

import { memo } from "react";
import { getChange, type Num } from "@/lib/change";
import { getRest, type ChartGroup } from "@/lib/chart-groups";
import { divisorOf, formatNumber } from "@/lib/format";
import { periodsPerYear, type Mode, type Period } from "@/lib/periods";
import type { Unit } from "@/lib/units";

const HEIGHT = 228;
const TOP = 16;
const BOTTOM = 40;
const GRAY = "var(--gray)";

export type ChartStyle = "single" | "stack" | "line";

type Props = {
  group: ChartGroup;
  /** ทุกงวด รวมงวดก่อนช่วงที่แสดง เพื่อใช้คิด %YoY */
  periods: Period[];
  /** เริ่มแสดงจากงวดที่เท่าไร */
  from: number;
  mode: Mode;
  yoy: boolean;
  style: ChartStyle;
  showPrice: boolean;
  unit: Unit;
  width: number;
};

type Series = { color: string; values: Num[]; joinGaps?: boolean };

/** ระยะห่างของเส้นแกนที่เป็นเลขกลม ๆ เช่น 1, 2, 2.5, 5, 10 */
function niceStep(rough: number) {
  const power = 10 ** Math.floor(Math.log10(rough || 1));
  const digit = rough / power;
  return (digit <= 1 ? 1 : digit <= 2 ? 2 : digit <= 2.5 ? 2.5 : digit <= 5 ? 5 : 10) * power;
}

function makeScale(low: number, high: number) {
  if (!(high > low)) {
    const pad = Math.abs(low) * 0.1 || 1;
    low -= pad;
    high += pad;
  }
  const step = niceStep((high - low) / 4);
  const min = Math.floor(low / step + 1e-9) * step;
  const max = Math.ceil(high / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = min; v <= max + step * 1e-6; v += step) ticks.push(Math.abs(v) < step * 1e-6 ? 0 : v);
  const y = (value: number) =>
    TOP + (HEIGHT - TOP - BOTTOM) * (1 - (Math.max(min, Math.min(max, value)) - min) / (max - min));
  return { min, max, step, ticks, y };
}

/** ค่าที่โดดมากทำให้แท่งอื่นเตี้ยจนอ่านไม่ได้ จึงตัดออกจากช่วงแกนของ %YoY */
function trimOutliers(values: number[]) {
  if (values.length < 6) return values;
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length / 4)];
  const q3 = sorted[Math.floor((sorted.length * 3) / 4)];
  const reach = 3 * (q3 - q1 || 1);
  return sorted.filter((v) => v >= q1 - reach && v <= q3 + reach);
}

const sumBy = (values: number[], keep: (v: number) => boolean) =>
  values.filter(keep).reduce((a, b) => a + b, 0);

export function getLayout(width: number, count: number, hasPrice: boolean) {
  const left = 62;
  const right = hasPrice ? 38 : 8;
  const slot = (width - left - right) / count;
  return { left, right, slot, x: (i: number) => left + slot * (i + 0.5) };
}

export const MetricChart = memo(function MetricChart({
  group, periods, from, mode, yoy, style, showPrice, unit, width,
}: Props) {
  const { item, parts } = group;
  const shown = periods.slice(from);
  const isPrice = item.key === "price";
  const asChange = yoy && !isPrice;
  const divisor = divisorOf(item.kind, unit);

  const valuesOf = (key: string, sign = 1): Num[] =>
    shown.map((period, i) => {
      const now = period.values[key];
      if (asChange) {
        const before = periods[from + i - periodsPerYear(mode)]?.values[key];
        return getChange(now, before, item.kind).value;
      }
      return now == null ? null : (sign * now) / divisor;
    });

  const total = valuesOf(item.key);
  const series: Series[] =
    style === "single"
      ? []
      : parts.map((part) => ({
          color: part.color,
          values: valuesOf(part.item.key, asChange ? 1 : part.sign),
          joinGaps: ["goodwill", "otherIntangibles"].includes(part.item.key), // MINT มีเฉพาะไตรมาส 4
        }));
  const stacked = style === "stack";
  if (stacked) {
    series.push({
      color: GRAY,
      values: shown.map((period) => (getRest(group, period) ?? 0) / divisor),
    });
  }
  const isLine =
    style === "line" ||
    (!asChange &&
      (["percent", "times", "days"].includes(item.kind) ||
        ["price", "epsTtm", "bookValuePerShare"].includes(item.key)));

  const prices = showPrice && !isPrice ? shown.map((p) => p.values.price) : [];
  const priceValues = prices.filter((v) => v !== null);

  // ช่วงของแกนตั้ง
  const stackAt = (i: number) => series.map((s) => s.values[i] ?? 0);
  const all = (
    stacked
      ? total.flatMap((v, i) =>
          v === null ? [] : [v, sumBy(stackAt(i), (n) => n > 0), sumBy(stackAt(i), (n) => n < 0)],
        )
      : [total, ...series.map((s) => s.values)].flat()
  ).filter((v) => v !== null);
  if (all.length === 0) return <p className="empty">ไม่มีข้อมูลในช่วงนี้</p>;

  const range = asChange ? trimOutliers(all) : all;
  let low = Math.min(...range);
  let high = Math.max(...range);
  // ยอดติดลบที่เล็กมาก ไม่ต้องขยายแกนลงไปทั้งช่อง
  const tinyNegative = !asChange && style !== "single" && low < 0 && -low < 0.04 * high;
  if (tinyNegative) low = 0;
  else if (isLine) {
    const pad = (high - low) * 0.12 || Math.abs(high) * 0.1 || 1;
    low -= pad;
    high += pad;
  } else {
    low = Math.min(0, low);
    high = Math.max(0, high);
  }

  const { min, max, step, ticks, y } = makeScale(low, high);
  const digits = Number.isInteger(step) ? 0 : Number.isInteger(Math.round(step * 1e6) / 1e5) ? 1 : 2;
  const { left, right, slot, x } = getLayout(width, shown.length, priceValues.length > 0);
  const bottom = HEIGHT - BOTTOM;
  const barWidth = Math.min(34, Math.max(3, slot * 0.72));
  const dot = slot < 13 ? 2.3 : 3.4;

  const line = (s: Series, thick = 2) => {
    let path = "";
    let pen = false;
    s.values.forEach((v, i) => {
      if (v === null) {
        if (!s.joinGaps) pen = false;
        return;
      }
      path += `${pen ? "L" : "M"}${x(i)} ${y(v)}`;
      pen = true;
    });
    return (
      <g key={s.color}>
        <path d={path} fill="none" stroke={s.color} strokeWidth={thick} strokeLinejoin="round" />
        {s.values.map(
          (v, i) =>
            v !== null && (
              <circle key={i} cx={x(i)} cy={y(v)} r={dot} fill={s.color} stroke="var(--card)" />
            ),
        )}
      </g>
    );
  };

  const stack = (i: number) => {
    let up = 0;
    let down = 0;
    return series.map((s, j) => {
      const value = s.values[i];
      if (!value) return null;
      const start = value > 0 ? up : down;
      const end = start + value;
      if (value > 0) up = end;
      else down = end;
      const top = y(Math.max(start, end));
      const height = y(Math.min(start, end)) - top;
      return (
        <rect
          key={j}
          x={x(i) - barWidth / 2}
          y={top}
          width={barWidth}
          height={Math.max(0.6, height - (height > 3 ? 1 : 0))}
          fill={s.color}
        />
      );
    });
  };

  // ช่วงของแต่ละปี ใช้ทำแถบสีสลับและเส้นคั่น
  const years = [...new Set(shown.map((p) => p.year))].map((year) => {
    const start = shown.findIndex((p) => p.year === year);
    return { year, start, count: shown.filter((p) => p.year === year).length };
  });

  const priceScale =
    priceValues.length > 0
      ? (() => {
          const a = Math.min(...priceValues);
          const b = Math.max(...priceValues);
          const pad = (b - a) * 0.12 || 1;
          return makeScale(a - pad, b + pad);
        })()
      : null;
  const pricePath = prices
    .map((v, i) =>
      v === null ? "" : `${i > 0 && prices[i - 1] !== null ? "L" : "M"}${x(i)} ${priceScale!.y(v)}`,
    )
    .join("");

  return (
    <svg width={width} height={HEIGHT} role="img" aria-label={`กราฟ${item.name}`}>
      {mode !== "y" &&
        years.map(({ year, start, count }) => {
          const x0 = left + slot * start;
          const w = slot * count;
          return (
            <g key={year}>
              {year % 2 === 1 && (
                <rect x={x0} y={TOP} width={w} height={bottom - TOP + 36} fill="var(--band)" />
              )}
              {start > 0 && (
                <line x1={x0} x2={x0} y1={TOP} y2={bottom + 36} stroke="var(--strong-line)" />
              )}
              {w > 20 && (
                <text className="year" x={x0 + w / 2} y={HEIGHT - 7} textAnchor="middle">
                  {w < 36 ? `'${String(year).slice(2)}` : year}
                </text>
              )}
            </g>
          );
        })}

      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
          <text x={left - 6} y={y(tick) + 4} textAnchor="end">{formatNumber(tick, digits)}</text>
        </g>
      ))}
      {min < 0 && (
        <line x1={left} x2={width - right} y1={y(0)} y2={y(0)} stroke="var(--strong-line)" />
      )}

      {shown.map((period, i) =>
        mode === "y" ? (
          <text key={i} x={x(i)} y={HEIGHT - 20} textAnchor="middle">
            {slot < 36 ? `'${period.label.slice(2)}` : period.label}
          </text>
        ) : (
          slot >= 6.5 && (
            <text key={i} x={x(i)} y={bottom + 15} textAnchor="middle" style={{ fontSize: slot < 9 ? 9.5 : slot < 11 ? 10.5 : 12 }}>
              {period.quarter}
            </text>
          )
        ),
      )}

      {stacked && total.map((v, i) => v !== null && <g key={i}>{stack(i)}</g>)}
      {stacked && min < 0 && total.map((v, i) => v !== null && (
        <rect key={i} x={x(i) - barWidth / 2 - 1} y={y(v) - 1.75} width={barWidth + 2} height={3.5} fill="var(--ink)" stroke="var(--card)" />
      ))}
      {style === "line" && series.map((s) => line(s))}
      {style === "line" && line({ color: "var(--ink)", values: total }, 2.6)}
      {style === "single" && isLine && line({ color: "var(--c1)", values: total, joinGaps: item.key === "goodwillToAssets" })}
      {style === "single" && !isLine && total.map((v, i) =>
        v ? (
          <rect
            key={i}
            x={x(i) - barWidth / 2}
            y={y(Math.max(v, 0))}
            width={barWidth}
            height={Math.max(1, y(Math.min(v, 0)) - y(Math.max(v, 0)))}
            rx={2}
            fill={v < 0 ? "var(--negative)" : "var(--c1)"}
          />
        ) : null,
      )}
      {asChange && shown.map((_, i) => {
        const values = [total, ...series.map((s) => s.values)].map((v) => v[i]);
        return (
          <g key={i} className="clipped">
            {values.some((v) => v !== null && v > max) && <text x={x(i)} y={TOP - 4} textAnchor="middle">▲</text>}
            {values.some((v) => v !== null && v < min) && <text x={x(i)} y={bottom - 3} textAnchor="middle">▼</text>}
          </g>
        );
      })}

      {priceScale && (
        <g className="price">
          <path d={pricePath} fill="none" stroke="var(--card)" strokeWidth={4} opacity={0.7} />
          <path d={pricePath} fill="none" stroke="var(--price)" strokeWidth={2} strokeDasharray="5 3" />
          {prices.map((v, i) => v !== null && (
            <circle key={i} cx={x(i)} cy={priceScale.y(v)} r={2.8} fill="var(--price)" stroke="var(--card)" />
          ))}
          {priceScale.ticks.map((tick) => (
            <text key={tick} x={width - right + 6} y={priceScale.y(tick) + 4}>
              {formatNumber(tick, Number.isInteger(priceScale.step) ? 0 : 1)}
            </text>
          ))}
        </g>
      )}
    </svg>
  );
});

/** แถบไฮไลต์ของงวดที่ชี้หรือปักหมุดอยู่ แยกออกมาเพื่อไม่ต้องวาดกราฟใหม่ทุกครั้งที่ขยับเมาส์ */
export function ChartHighlight({
  index, count, width, hasPrice,
}: { index: number; count: number; width: number; hasPrice: boolean }) {
  const { slot, left } = getLayout(width, count, hasPrice);
  return (
    <span
      className="highlight"
      style={{ left: left + slot * index, width: slot, top: TOP, height: HEIGHT - TOP - BOTTOM + 20 }}
    />
  );
}
