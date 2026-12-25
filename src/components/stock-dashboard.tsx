"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { groupCharts, PRESETS, removeChart, type ChartGroup } from "@/lib/chart-groups";
import type { CompanyFinancials } from "@/lib/financials";
import { firstShown, getPeriods, type Mode } from "@/lib/periods";
import type { Price } from "@/lib/prices";
import { toggled, updateSettings, useSettings, type Settings } from "@/lib/settings";
import { ITEMS, SECTIONS } from "@/lib/statements";
import { pickUnit } from "@/lib/units";
import { ChartCard, ChartTooltip, type Pointer } from "./chart-card";
import { DividendTables } from "./dividend-tables";
import { StatementSection } from "./statement-section";
import { StockPicker, type StockOption } from "./stock-picker";

const MODES: [Mode, string][] = [
  ["q", "รายไตรมาส"], ["ttm", "TTM (4 ไตรมาสล่าสุด)"], ["y", "รายปี"],
];
const VIEWS: [Settings["view"], string][] = [["value", "มูลค่า"], ["yoy", "%YoY"]];
const RANGES: [Settings["years"], string][] = [[3, "3 ปี"], [5, "5 ปี"], [99, "ทั้งหมด"]];
const NOTES: Record<Mode, string> = {
  q: "รายไตรมาส: เลขใต้แท่งคือไตรมาส 1–4 เส้นตั้งและแถบสีคั่นแต่ละปี",
  ttm: "TTM: แต่ละจุดคือผลรวม 4 ไตรมาสล่าสุด ส่วนงบดุลใช้ยอด ณ สิ้นงวด",
  y: "รายปี: แสดงเฉพาะปีที่มีงบครบ 4 ไตรมาส",
};

function Segment<T extends string | number>({
  label, options, value, onChange,
}: { label: string; options: [T, string][]; value: T; onChange: (value: T) => void }) {
  return (
    <span className="segment" role="group" aria-label={label}>
      {options.map(([option, name]) => (
        <button key={option} aria-pressed={option === value} onClick={() => onChange(option)}>
          {name}
        </button>
      ))}
    </span>
  );
}

type Props = { company: CompanyFinancials; prices: Price[]; stocks: StockOption[] };

export function StockDashboard({ company, prices, stocks }: Props) {
  const settings = useSettings();
  const { mode, view, years, picked, hiddenTables, lineCharts } = settings;
  const { quarterly_results: results, dividends } = company;
  const [pointer, setPointer] = useState<Pointer | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);

  const unit = useMemo(() => pickUnit(results.map((r) => r.total_revenue), 1_000_000_000), [results]);
  const periods = useMemo(
    () => getPeriods(results, dividends, prices, mode),
    [results, dividends, prices, mode],
  );
  const from = Math.max(firstShown(mode), periods.length - years * (mode === "y" ? 1 : 4));
  const count = periods.length - from;

  const hasPrices = prices.length > 0;
  const showPrice = hasPrices && settings.showPrice;
  const visible = useMemo(
    () => picked.filter((id) => hasPrices || !ITEMS.get(id)!.needsPrice),
    [picked, hasPrices],
  );
  const groups = useMemo(() => groupCharts(visible), [visible]);
  const yoy = view === "yoy";

  // งวดที่ชี้อยู่มาก่อน ถ้าไม่ชี้ใช้งวดที่ปักหมุด ถ้าไม่มีเลยใช้งวดล่าสุด
  const pinIndex = periods.findIndex((p) => p.label === pinned) - from;
  const marked = pointer?.index ?? (pinIndex >= 0 ? pinIndex : null);
  const active = Math.min(marked ?? count - 1, count - 1);

  const onPin = useCallback(
    (index: number) => {
      const label = periods[from + index].label;
      setPinned((now) => (now === label ? null : label));
    },
    [periods, from],
  );
  const onToggle = useCallback((id: string) => updateSettings({ picked: toggled(picked, id) }), [picked]);
  const onRemove = useCallback(
    (group: ChartGroup) => updateSettings({ picked: removeChart(picked, group) }),
    [picked],
  );
  const onStyle = useCallback(
    (id: string) => updateSettings({ lineCharts: toggled(lineCharts, id) }),
    [lineCharts],
  );
  const onHide = useCallback(
    (id: string) => updateSettings({ hiddenTables: toggled(hiddenTables, id) }),
    [hiddenTables],
  );

  // ความกว้างของกราฟเปลี่ยนตามจอ
  const grid = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!grid.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const columns = getComputedStyle(entry.target).gridTemplateColumns.split(" ");
      setWidth(Math.max(260, Math.floor(parseFloat(columns[0])) - 26));
    });
    observer.observe(grid.current);
    return () => observer.disconnect();
  }, []);

  // ปักหมุดแล้วกดลูกศรซ้ายขวาเลื่อนงวด กด Esc เลิกปักหมุด
  useEffect(() => {
    if (pinned === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).tagName === "INPUT") return;
      if (event.key === "Escape") return setPinned(null);
      const by = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      const next = periods[from + pinIndex + by];
      if (by === 0 || !next || pinIndex + by < 0) return;
      event.preventDefault();
      setPinned(next.label);
    };
    const hideTooltip = () => setPointer(null);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", hideTooltip, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", hideTooltip);
    };
  }, [pinned, pinIndex, periods, from]);

  const allHidden = SECTIONS.every((section) => hiddenTables.includes(section.id));
  const change = (next: Partial<Settings>) => {
    setPointer(null);
    updateSettings(next);
  };

  if (count <= 0) {
    return (
      <>
        <div className="row"><StockPicker stocks={stocks} current={company.symbol} /></div>
        <p className="empty">ยังไม่มีข้อมูลเพียงพอสำหรับมุมมองนี้</p>
      </>
    );
  }

  return (
    <>
      <h1 className="visually-hidden">{company.symbol}</h1>
      <div className="toolbar">
        <div className="row">
          <StockPicker stocks={stocks} current={company.symbol} />
          <span className="muted">{company.name_th}</span>
        </div>
        <div className="row">
          <Segment label="ช่วงเวลา" options={MODES} value={mode} onChange={(v) => change({ mode: v })} />
          <Segment label="แสดงเป็น" options={VIEWS} value={view} onChange={(v) => change({ view: v })} />
          <Segment label="ย้อนหลัง" options={RANGES} value={years} onChange={(v) => change({ years: v })} />
          {hasPrices && (
            <label className="check">
              <input
                type="checkbox"
                checked={settings.showPrice}
                onChange={() => change({ showPrice: !settings.showPrice })}
              />
              <span className="price-key" /> ราคาปิดสิ้นงวด (แกนขวา)
            </label>
          )}
        </div>
      </div>

      <div className="row between">
        <div className="row">
          <span className="muted">ชุดกราฟ</span>
          {Object.entries(PRESETS).map(([name, ids]) => (
            <button className="btn" key={name} onClick={() => change({ picked: ids })}>{name}</button>
          ))}
          <button className="btn" onClick={() => change({ picked: [] })}>ล้างทั้งหมด</button>
        </div>
        <div className="muted">
          {pinIndex >= 0 ? (
            <>
              ปักหมุด <b>{pinned}</b> อยู่{" "}
              <button className="btn" onClick={() => setPinned(null)}>เลิกปักหมุด</button>
            </>
          ) : (
            "ชี้กราฟเพื่อดูค่า คลิกเพื่อปักหมุดงวด"
          )}
        </div>
      </div>
      <p className="note">
        {NOTES[mode]}
        {yoy && " · ▲▼ คือค่าที่เกินแกน ชี้เพื่อดูตัวเลขจริง ฐานปีก่อนที่ติดลบหรือเป็นศูนย์จะไม่มีแท่ง"}
      </p>

      <div id="charts" className="charts" ref={grid}>
        {width > 0 && groups.map((group) => (
          <ChartCard
            key={group.item.id}
            {...{ group, periods, from, active, mode, yoy, showPrice, unit, width }}
            {...{ onPin, onToggle, onRemove, onStyle }}
            highlighted={marked !== null}
            asLine={lineCharts.includes(group.item.id)}
            picked={picked}
            onPoint={setPointer}
          />
        ))}
        {groups.length === 0 && (
          <p className="empty">ยังไม่ได้เลือกรายการ ติ๊กช่องหน้ารายการในงบด้านล่าง หรือกดชุดกราฟด้านบน</p>
        )}
      </div>
      {pointer && <ChartTooltip {...{ pointer, periods, from, mode, unit }} />}

      <div className="row statements-title">
        <h2>งบการเงิน</h2>
        <button
          className="btn"
          onClick={() => change({ hiddenTables: allHidden ? [] : SECTIONS.map((s) => s.id) })}
        >
          {allHidden ? "แสดงตารางตัวเลขทั้งหมด" : "ซ่อนตารางตัวเลขทั้งหมด"}
        </button>
        <span className="note">
          ติ๊กช่องหน้ารายการเพื่อเพิ่มเป็นกราฟ ติ๊กรายการย่อยพร้อมหัวข้อใหญ่ จะแสดงอยู่ในกราฟเดียวกัน
        </span>
      </div>
      <nav className="row jump" aria-label="หัวข้องบ">
        {SECTIONS.map(({ id, title }) => <a key={id} href={`#${id}`}>{title}</a>)}
      </nav>
      <div className={allHidden ? "statements compact" : "statements"}>
        {SECTIONS.map((section) => (
          <StatementSection
            key={section.id}
            {...{ section, periods, from, mode, yoy, unit, picked, hasPrices, onToggle, onHide, onPin }}
            highlight={marked}
            hidden={hiddenTables.includes(section.id)}
          >
            {section.id === "dividends" && <DividendTables dividends={dividends} results={results} />}
          </StatementSection>
        ))}
      </div>
      <a className="to-charts" href="#charts">แสดงอยู่ {groups.length} กราฟ · <b>ดูกราฟ ↑</b></a>
    </>
  );
}
