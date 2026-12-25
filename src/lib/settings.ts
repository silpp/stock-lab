import { useSyncExternalStore } from "react";
import { PRESETS } from "./chart-groups";
import type { Mode } from "./periods";
import { ITEMS } from "./statements";

/** สิ่งที่ผู้ใช้เลือกไว้ จำในเบราว์เซอร์เครื่องนั้น และใช้ร่วมกันทุกหุ้น */
export type Settings = {
  mode: Mode;
  view: "value" | "yoy";
  years: 3 | 5 | 99;
  showPrice: boolean;
  picked: string[];
  /** กราฟที่เลือกเป็นเส้น นอกนั้นเป็นแท่งซ้อน */
  lineCharts: string[];
  hiddenTables: string[];
};

const KEY = "stock-lab-settings";
const DEFAULTS: Settings = {
  mode: "q",
  view: "value",
  years: 5,
  showPrice: true,
  picked: PRESETS["ชุดเริ่มต้น"],
  lineCharts: [],
  hiddenTables: [],
};

let current: Settings | null = null;
const listeners = new Set<() => void>();

function read(): Settings {
  if (current) return current;
  current = DEFAULTS;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Settings>;
    current = { ...DEFAULTS, ...saved };
    current.picked = current.picked.filter((id) => ITEMS.has(id));
  } catch {
    // อ่านไม่ได้ก็ใช้ค่าเริ่มต้น
  }
  return current;
}

export function updateSettings(change: Partial<Settings>) {
  current = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // บันทึกไม่ได้ก็ยังใช้งานต่อได้
  }
  listeners.forEach((listener) => listener());
}

export const toggled = (list: string[], id: string) =>
  list.includes(id) ? list.filter((other) => other !== id) : [...list, id];

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useSettings = () => useSyncExternalStore(subscribe, read, () => DEFAULTS);
