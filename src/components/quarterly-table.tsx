"use client";

import Link from "next/link";
import { useState } from "react";
import { getChange, type Kind, type Num } from "@/lib/change";
import { formatDate, formatValue } from "@/lib/format";
import { MILLION } from "@/lib/units";
import { ChangeText } from "./change-text";

const COLUMNS = [
  ["sales_revenue", "รายได้จากการขาย", "money"],
  ["grossMargin", "อัตรากำไรขั้นต้น", "percent"],
  ["ebitda", "EBITDA", "money"],
  ["net_profit", "กำไรสุทธิ", "money"],
] as const satisfies readonly (readonly [string, string, Kind])[];

export type QuarterSummary = { label: string; filedOn: string; values: Record<string, Num> };
type Props = { stocks: { symbol: string; quarters: QuarterSummary[] }[] };

export function QuarterlyTable({ stocks }: Props) {
  const labels = [...new Set(stocks.flatMap((s) => s.quarters.map((q) => q.label)))]
    .sort((a, b) => b.slice(2).localeCompare(a.slice(2)) || b.localeCompare(a));
  const [label, setLabel] = useState(labels[0]);

  return (
    <>
      <div className="row">
        <h1>ผลประกอบการรายไตรมาส</h1>
        <select aria-label="เลือกไตรมาส" value={label} onChange={(e) => setLabel(e.target.value)}>
          {labels.map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      <p className="note">เทียบหุ้นทุกตัวในไตรมาสเดียวกัน หน่วยล้านบาท กดชื่อหุ้นเพื่อเปิดหน้าหุ้นรายตัว</p>
      <div className="card scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">หุ้น</th>
              {COLUMNS.map(([key, name]) => [
                <th key={key} scope="col">{name}</th>,
                <th key={`${key}-yoy`} scope="col">YoY</th>,
              ])}
              <th scope="col">กำไรเทียบไตรมาสก่อน</th>
              <th scope="col">วันที่ส่งงบ</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map(({ symbol, quarters }) => {
              const index = quarters.findIndex((q) => q.label === label);
              const now = quarters[index];
              return (
                <tr key={symbol}>
                  <th scope="row">
                    <Link className="stock-link" href={`/stocks/${symbol.toLowerCase()}`}>{symbol}</Link>
                  </th>
                  {COLUMNS.map(([key, , kind]) => [
                    <td key={key}><b>{formatValue(now?.values[key], kind, MILLION)}</b></td>,
                    <td key={`${key}-yoy`}>
                      <ChangeText
                        change={getChange(now?.values[key], quarters[index - 4]?.values[key], kind)}
                        kind={kind}
                      />
                    </td>,
                  ])}
                  <td>
                    <ChangeText
                      change={getChange(now?.values.net_profit, quarters[index - 1]?.values.net_profit, "money")}
                      kind="money"
                    />
                  </td>
                  <td>{now ? formatDate(now.filedOn) : "ยังไม่มีงบ"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
