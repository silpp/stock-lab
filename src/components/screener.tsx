"use client";

import Link from "next/link";
import { useState } from "react";
import { formatValue, unitLabel } from "@/lib/format";
import { METRICS, passes, type Condition, type ScreenerStock } from "@/lib/screener";
import { MILLION } from "@/lib/units";

const PRESETS: Record<string, Condition[]> = {
  "กำไรดี หนี้ไม่สูง": [
    { metric: "roe", operator: ">=", value: 15 },
    { metric: "netDebtToEquity", operator: "<=", value: 1.5 },
  ],
  กำลังเติบโต: [
    { metric: "salesGrowth", operator: ">=", value: 3 },
    { metric: "profitGrowth", operator: ">=", value: 5 },
  ],
};

type Props = { stocks: ScreenerStock[]; hasPrices: boolean };

export function Screener({ stocks, hasPrices }: Props) {
  const [conditions, setConditions] = useState(PRESETS["กำไรดี หนี้ไม่สูง"]);
  const metrics = METRICS.filter((m) => hasPrices || !m.needsPrice);
  const edit = (index: number, change: Partial<Condition>) =>
    setConditions(conditions.map((c, i) => (i === index ? { ...c, ...change } : c)));

  const results = stocks
    .map((stock) => ({ stock, checks: conditions.map((c) => passes(stock, c)) }))
    .sort((a, b) => b.checks.filter(Boolean).length - a.checks.filter(Boolean).length);
  const passed = results.filter((r) => r.checks.every(Boolean)).length;

  return (
    <>
      <h1>คัดกรองหุ้น</h1>
      <p className="note">ใช้ตัวเลข 4 ไตรมาสล่าสุดของแต่ละหุ้น ต้องผ่านทุกเงื่อนไข ช่องที่ไม่มีข้อมูลถือว่าไม่ผ่าน</p>
      <div className="card">
        <div className="row">
          <span className="muted">ชุดเงื่อนไข</span>
          {Object.entries(PRESETS).map(([name, preset]) => (
            <button className="btn" key={name} onClick={() => setConditions(preset)}>{name}</button>
          ))}
        </div>
        {conditions.map((condition, i) => (
          <div className="row condition" key={i}>
            <select aria-label="ตัวชี้วัด" value={condition.metric} onChange={(e) => edit(i, { metric: e.target.value })}>
              {metrics.map((m) => (
                <option key={m.key} value={m.key}>{m.name} ({unitLabel(m.kind, MILLION)})</option>
              ))}
            </select>
            <select
              aria-label="เงื่อนไข"
              value={condition.operator}
              onChange={(e) => edit(i, { operator: e.target.value as Condition["operator"] })}
            >
              <option value=">=">≥</option>
              <option value="<=">≤</option>
            </select>
            <input
              type="number" step="any" aria-label="ค่า" defaultValue={condition.value}
              key={`${condition.metric}-${i}-${conditions.length}`}
              onChange={(e) => edit(i, { value: Number(e.target.value) })}
            />
            <button className="btn" onClick={() => setConditions(conditions.filter((_, j) => j !== i))}>ลบ</button>
          </div>
        ))}
        <button
          className="btn"
          onClick={() => setConditions([...conditions, { metric: "netMargin", operator: ">=", value: 5 }])}
        >
          + เพิ่มเงื่อนไข
        </button>
      </div>

      <h2 className="result-title">ผ่านทุกเงื่อนไข {passed} จาก {stocks.length} หุ้น</h2>
      <div className="card scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">หุ้น</th>
              <th scope="col">ผล</th>
              {conditions.map((c, i) => (
                <th scope="col" key={i}>{METRICS.find((m) => m.key === c.metric)!.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {results.map(({ stock, checks }) => (
              <tr key={stock.symbol}>
                <th scope="row">
                  <Link className="stock-link" href={`/stocks/${stock.symbol.toLowerCase()}`}>{stock.symbol}</Link>
                </th>
                <td>{checks.every(Boolean) ? <b className="up">ผ่าน</b> : <span className="muted">ไม่ผ่าน</span>}</td>
                {conditions.map((c, i) => (
                  <td key={i}>
                    {formatValue(stock.values[c.metric], METRICS.find((m) => m.key === c.metric)!.kind, MILLION)}{" "}
                    <span className={checks[i] ? "up" : "down"}>{checks[i] ? "✓" : "✗"}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
