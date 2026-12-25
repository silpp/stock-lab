"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type KeyboardEvent } from "react";

export type StockOption = { symbol: string; name_th: string; business: string };

const pathOf = (symbol: string) => `/stocks/${symbol.toLowerCase()}`;

/** ช่องเลือกหุ้นที่พิมพ์ค้นหาได้ จากชื่อย่อ ชื่อบริษัท หรือประเภทธุรกิจ */
export function StockPicker({ stocks, current }: { stocks: StockOption[]; current: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<string | null>(null); // null = ยังไม่เปิดรายการ
  const [cursor, setCursor] = useState(0);

  const word = (query ?? "").trim().toLowerCase();
  const matches = stocks
    .filter((s) => `${s.symbol} ${s.name_th} ${s.business}`.toLowerCase().includes(word))
    .sort((a, b) => {
      const starts = (s: StockOption) => Number(s.symbol.toLowerCase().startsWith(word));
      return starts(b) - starts(a);
    });
  const open = query !== null;

  const show = () => {
    setQuery("");
    setCursor(Math.max(0, stocks.findIndex((s) => s.symbol === current)));
  };
  const choose = (stock: StockOption | undefined) => {
    if (!stock) return;
    setQuery(null);
    input.current?.blur();
    router.push(pathOf(stock.symbol));
  };
  const step = (by: number) => {
    const index = stocks.findIndex((s) => s.symbol === current);
    router.push(pathOf(stocks[(index + by + stocks.length) % stocks.length].symbol));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return show();
      const by = event.key === "ArrowDown" ? 1 : -1;
      if (matches.length > 0) setCursor((cursor + by + matches.length) % matches.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (open) choose(matches[cursor]);
    } else if (event.key === "Escape") {
      setQuery(null);
    }
  };

  return (
    <>
      <button className="btn" onClick={() => step(-1)} aria-label="หุ้นก่อนหน้า">◀</button>
      <span className="picker">
        <input
          ref={input}
          role="combobox"
          aria-label="พิมพ์ค้นหาหรือเลือกหุ้น"
          aria-expanded={open}
          aria-controls="stock-options"
          aria-autocomplete="list"
          aria-activedescendant={open && matches[cursor] ? `stock-${matches[cursor].symbol}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={open ? "พิมพ์ชื่อหุ้น" : undefined}
          value={query ?? current}
          onFocus={show}
          onClick={() => !open && show()}
          onBlur={() => setQuery(null)}
          onChange={(event) => {
            setQuery(event.target.value);
            setCursor(0);
          }}
          onKeyDown={onKeyDown}
        />
        {open && (
          <ul id="stock-options" role="listbox">
            {matches.map((stock, i) => (
              <li
                key={stock.symbol}
                id={`stock-${stock.symbol}`}
                role="option"
                aria-selected={i === cursor}
                onPointerDown={(event) => {
                  event.preventDefault(); // ไม่ให้ช่องพิมพ์เสียโฟกัสก่อนเลือก
                  choose(stock);
                }}
              >
                <b>{stock.symbol}</b> {stock.business}
                <br />
                {stock.name_th}
              </li>
            ))}
            {matches.length === 0 && <li>ไม่พบหุ้นนี้</li>}
          </ul>
        )}
      </span>
      <button className="btn" onClick={() => step(1)} aria-label="หุ้นถัดไป">▶</button>
    </>
  );
}
