import type { Kind } from "./change";

type Line = {
  key: string;
  name: string;
  kind?: Kind; // ไม่ใส่ = เงิน
  minus?: boolean; // รายจ่าย ต้องลบออกจากหัวข้อใหญ่
  needsPrice?: boolean; // ใช้ราคาหุ้น จึงซ่อนเมื่อไม่มีไฟล์ราคา
  children?: Line[];
};

export type Section = {
  id: string;
  title: string;
  note: string;
  /** งบการเงิน = หัวข้อใหญ่เป็นตัวหนาและหน่วยเป็นเงิน */
  statement?: boolean;
  lines: Line[];
};

const line = (key: string, name: string, children?: Line[]): Line => ({ key, name, children });
const minus = (key: string, name: string): Line => ({ key, name, minus: true });
const ratio = (key: string, name: string, kind: Kind, needsPrice = false): Line => ({
  key, name, kind, needsPrice,
});

export const SECTIONS: Section[] = [
  {
    id: "income",
    title: "งบกำไรขาดทุน",
    note: 'รายได้รวม + ส่วนแบ่งกำไรบริษัทร่วม − ค่าใช้จ่ายรวม = EBIT · บรรทัด "รายการอื่น" คือส่วนที่บริษัทรวมไว้ในยอดรวมแต่ไม่อยู่ในบรรทัดหลัก',
    statement: true,
    lines: [
      line("total_revenue", "รายได้รวม", [
        line("sales_revenue", "รายได้จากการขายและบริการ"),
        line("other_income", "รายได้อื่น (รวมดอกเบี้ยและปันผลรับ)"),
        line("revenueOther", "กำไรอื่นและรายการอื่นในรายได้รวม"),
      ]),
      line("expenses", "ค่าใช้จ่ายรวม (ก่อนดอกเบี้ยและภาษี)", [
        line("cost_of_sales", "ต้นทุนขายและบริการ"),
        line("sga", "ค่าใช้จ่ายขายและบริหาร (SG&A)"),
        line("expensesOther", "ขาดทุนอื่นและรายการอื่นในค่าใช้จ่าย"),
      ]),
      line("grossProfit", "กำไรขั้นต้น"),
      line("ebitda", "EBITDA", [
        line("ebit", "EBIT"),
        line("depreciation", "ค่าเสื่อมราคาและตัดจำหน่าย"),
      ]),
      line("ebit", "กำไรก่อนดอกเบี้ยและภาษี (EBIT)", [
        line("coreEbit", "EBIT ธุรกิจหลัก (กำไรขั้นต้น + รายได้อื่น − SG&A)"),
        line("other_gains", "กำไร/ขาดทุนอื่นและอัตราแลกเปลี่ยน"),
        line("associates_profit", "ส่วนแบ่งกำไรบริษัทร่วม"),
      ]),
      line("profit_before_tax", "กำไรก่อนภาษี", [
        line("ebit", "EBIT"),
        minus("finance_cost", "ต้นทุนการเงิน (ดอกเบี้ย)"),
      ]),
      minus("tax", "ภาษีเงินได้"),
      line("profit_total", "กำไรสุทธิรวมทั้งกลุ่ม", [
        line("net_profit", "กำไรสุทธิส่วนของบริษัทใหญ่"),
        line("minorityProfit", "กำไรส่วนของผู้ถือหุ้นรายย่อยในบริษัทลูก"),
      ]),
    ],
  },
  {
    id: "balance",
    title: "งบดุล (งบแสดงฐานะการเงิน)",
    note: "รวมสินทรัพย์ = รวมหนี้สินและส่วนของผู้ถือหุ้น · MINT แยกค่าความนิยมเฉพาะงบสิ้นปี ไตรมาสอื่นจึงเป็น –",
    statement: true,
    lines: [
      line("total_assets", "รวมสินทรัพย์", [
        line("current_assets", "สินทรัพย์หมุนเวียน", [
          line("cash", "เงินสดและรายการเทียบเท่า"),
          line("receivables", "ลูกหนี้การค้าและลูกหนี้อื่น"),
          line("inventories", "สินค้าคงเหลือ"),
          line("otherCurrentAssets", "สินทรัพย์หมุนเวียนอื่น"),
        ]),
        line("nonCurrentAssets", "สินทรัพย์ไม่หมุนเวียน", [
          line("ppe", "ที่ดิน อาคาร และอุปกรณ์"),
          line("right_of_use", "สินทรัพย์สิทธิการใช้ (สัญญาเช่า)"),
          line("intangible_assets", "สินทรัพย์ไม่มีตัวตนรวมค่าความนิยม", [
            line("goodwill", "ค่าความนิยม"),
            line("otherIntangibles", "สินทรัพย์ไม่มีตัวตนอื่น"),
          ]),
          line("otherNonCurrentAssets", "สินทรัพย์ไม่หมุนเวียนอื่น"),
        ]),
      ]),
      line("liabilitiesAndEquity", "รวมหนี้สินและส่วนของผู้ถือหุ้น", [
        line("total_liabilities", "รวมหนี้สิน", [
          line("current_liabilities", "หนี้สินหมุนเวียน", [
            line("payables", "เจ้าหนี้การค้าและเจ้าหนี้อื่น"),
            line("short_term_debt", "เงินกู้และหุ้นกู้ ครบกำหนดใน 1 ปี"),
            line("otherCurrentLiabilities", "หนี้สินหมุนเวียนอื่น (รวมสัญญาเช่าส่วนใน 1 ปี)"),
          ]),
          line("nonCurrentLiabilities", "หนี้สินไม่หมุนเวียน", [
            line("long_term_debt", "เงินกู้และหุ้นกู้ เกิน 1 ปี"),
            line("otherNonCurrentLiabilities", "หนี้สินไม่หมุนเวียนอื่น (รวมสัญญาเช่าส่วนเกิน 1 ปี)"),
          ]),
        ]),
        line("total_equity", "รวมส่วนของผู้ถือหุ้น", [
          line("equity_owners", "ส่วนของบริษัทใหญ่", [
            line("retained_earnings", "กำไรสะสม"),
            line("perpetual_bonds", "หุ้นกู้คล้ายทุน"),
            line("otherOwnersEquity", "ทุน ส่วนเกินมูลค่าหุ้น และอื่นๆ"),
          ]),
          line("minorityInterest", "ส่วนได้เสียที่ไม่มีอำนาจควบคุม"),
        ]),
      ]),
    ],
  },
  {
    id: "cash-flow",
    title: "งบกระแสเงินสด",
    note: "ตัวเลขในวงเล็บคือเงินสดจ่ายออก · กระแสเงินสดอิสระของ CPALL และ MINT (ตั้งแต่ปี 2021) ยังไม่หักดอกเบี้ยจ่าย ส่วน BDMS หักแล้ว",
    statement: true,
    lines: [
      line("operating_cash_flow", "เงินสดจากการดำเนินงาน (CFO)", [
        line("profit_total", "กำไรสุทธิรวมทั้งกลุ่ม"),
        line("depreciation", "บวกกลับค่าเสื่อมราคาและตัดจำหน่าย"),
        line("operatingOther", "เงินทุนหมุนเวียนและรายการปรับปรุงอื่น"),
      ]),
      line("investing_cash_flow", "เงินสดจากการลงทุน (CFI)", [
        minus("capex", "ซื้อที่ดิน อาคาร อุปกรณ์ (Capex)"),
        line("investingOther", "รายการลงทุนอื่น"),
      ]),
      line("financing_cash_flow", "เงินสดจากการจัดหาเงิน (CFF)", [
        minus("lease_payments", "จ่ายค่าเช่าตามสัญญาเช่า"),
        minus("dividends_paid", "จ่ายปันผลผู้ถือหุ้นบริษัทใหญ่"),
        minus("perpetual_interest", "จ่ายดอกเบี้ยหุ้นกู้คล้ายทุน"),
        line("financingOther", "กู้ยืม คืนเงินกู้ และรายการอื่น"),
      ]),
      line("netCashFlow", "เงินสดเปลี่ยนแปลงสุทธิ (ก่อนผลอัตราแลกเปลี่ยน)", [
        line("operating_cash_flow", "เงินสดจากการดำเนินงาน (CFO)"),
        line("investing_cash_flow", "เงินสดจากการลงทุน (CFI)"),
        line("financing_cash_flow", "เงินสดจากการจัดหาเงิน (CFF)"),
      ]),
      line("freeCashFlow", "กระแสเงินสดอิสระ (CFO − Capex)", [
        line("operating_cash_flow", "เงินสดจากการดำเนินงาน (CFO)"),
        minus("capex", "ซื้อที่ดิน อาคาร อุปกรณ์ (Capex)"),
      ]),
      line("freeCashFlowAfterLeases", "กระแสเงินสดอิสระหลังจ่ายค่าเช่า", [
        line("freeCashFlow", "กระแสเงินสดอิสระ"),
        minus("lease_payments", "จ่ายค่าเช่าตามสัญญาเช่า"),
      ]),
    ],
  },
  {
    id: "debt",
    title: "หนี้สินแบ่งตามภาระดอกเบี้ย",
    note: "มุมมองเสริม ใช้ตัวเลขชุดเดียวกับงบดุล",
    statement: true,
    lines: [
      line("liabilitiesByInterest", "รวมหนี้สิน (แบ่งตามภาระดอกเบี้ย)", [
        line("debt", "หนี้ที่มีดอกเบี้ย", [
          line("short_term_debt", "เงินกู้และหุ้นกู้ ครบกำหนดใน 1 ปี"),
          line("long_term_debt", "เงินกู้และหุ้นกู้ เกิน 1 ปี"),
        ]),
        line("lease_liabilities", "หนี้สินตามสัญญาเช่า"),
        line("nonInterestLiabilities", "หนี้สินที่ไม่มีดอกเบี้ย"),
      ]),
      line("netDebt", "หนี้ที่มีดอกเบี้ยสุทธิจากเงินสด", [
        line("debt", "หนี้ที่มีดอกเบี้ย"),
        minus("cash", "เงินสดและรายการเทียบเท่า"),
      ]),
      line("tangibleEquity", "ส่วนของผู้ถือหุ้นหักสินทรัพย์ไม่มีตัวตน", [
        line("total_equity", "รวมส่วนของผู้ถือหุ้น"),
        minus("intangible_assets", "สินทรัพย์ไม่มีตัวตนรวมค่าความนิยม"),
      ]),
    ],
  },
  {
    id: "margins",
    title: "อัตรากำไรและผลตอบแทน",
    note: "ROE และ ROA ใช้กำไร 4 ไตรมาสล่าสุด หารด้วยยอดเฉลี่ยต้นงวดและปลายงวด",
    lines: [
      ratio("grossMargin", "อัตรากำไรขั้นต้น", "percent"),
      ratio("sgaToSales", "SG&A ต่อรายได้จากการขาย", "percent"),
      ratio("ebitdaMargin", "EBITDA margin", "percent"),
      ratio("ebitMargin", "EBIT margin", "percent"),
      ratio("coreEbitMargin", "EBIT margin ธุรกิจหลัก", "percent"),
      ratio("netMargin", "อัตรากำไรสุทธิ", "percent"),
      ratio("roe", "ROE", "percent"),
      ratio("roa", "ROA", "percent"),
    ],
  },
  {
    id: "ratios",
    title: "ความแข็งแรงและเงินทุนหมุนเวียน",
    note: "จำนวนวันคิดจากยอดขายหรือต้นทุน 4 ไตรมาสล่าสุด",
    lines: [
      ratio("debtToEquity", "D/E (หนี้สินรวม)", "times"),
      ratio("interestBearingDebtToEquity", "D/E (เฉพาะหนี้มีดอกเบี้ย)", "times"),
      ratio("debtAndLeasesToEquity", "D/E (หนี้มีดอกเบี้ย + สัญญาเช่า)", "times"),
      ratio("netDebtToEquity", "Net D/E", "times"),
      ratio("interestCoverage", "ความสามารถจ่ายดอกเบี้ย (EBIT ÷ ดอกเบี้ย)", "times"),
      ratio("currentRatio", "สภาพคล่อง (Current ratio)", "times"),
      ratio("goodwillToAssets", "ค่าความนิยมต่อสินทรัพย์รวม", "percent"),
      ratio("receivableDays", "ระยะเวลาเก็บหนี้", "days"),
      ratio("inventoryDays", "ระยะเวลาขายสินค้า", "days"),
      ratio("payableDays", "ระยะเวลาจ่ายเจ้าหนี้", "days"),
      ratio("cashCycle", "วงจรเงินสด", "days"),
    ],
  },
  {
    id: "per-share",
    title: "ต่อหุ้นและมูลค่า",
    note: "มูลค่าทางบัญชีต่อหุ้นหักหุ้นกู้คล้ายทุนออกแล้ว",
    lines: [
      ratio("eps", "กำไรต่อหุ้น (EPS)", "baht"),
      ratio("epsTtm", "EPS 4 ไตรมาสล่าสุด", "baht"),
      ratio("bookValuePerShare", "มูลค่าทางบัญชีต่อหุ้น (BVPS)", "baht"),
      ratio("shares_outstanding", "จำนวนหุ้นหักหุ้นซื้อคืน", "shares"),
      ratio("price", "ราคาปิดสิ้นงวด", "baht", true),
      ratio("pe", "P/E (EPS 4 ไตรมาสล่าสุด)", "times", true),
      ratio("pbv", "P/BV", "times", true),
    ],
  },
  {
    id: "dividends",
    title: "เงินปันผล",
    note: "นับตามวันที่จ่ายเงินจริง ข้อมูลเริ่มปี 2021",
    lines: [
      ratio("dividendPerShare", "เงินปันผลที่จ่ายต่อหุ้น", "baht"),
      ratio("dividendYield", "อัตราผลตอบแทนปันผล (จ่าย 4 ไตรมาสล่าสุด ÷ ราคา)", "percent", true),
    ],
  },
];

export type Item = {
  /** หัวข้อใหญ่/รายการ เช่น "ebitda/ebit" เพราะรายการเดียวกันอยู่ได้หลายหัวข้อ */
  id: string;
  key: string;
  name: string;
  kind: Kind;
  minus: boolean;
  needsPrice: boolean;
  level: number;
  bold: boolean;
  parent: string | null;
  children: string[];
  order: number;
};

/** แถวทั้งหมดของแต่ละหมวด เรียงตามลำดับในงบ */
export const SECTION_ITEMS: Record<string, Item[]> = {};
/** ค้นรายการด้วย id */
export const ITEMS = new Map<string, Item>();

function addItem(section: Section, source: Line, top: string | null, parent: Item | null) {
  const id = top ? `${top}/${source.key}` : source.key;
  const level = parent ? parent.level + 1 : 0;
  const item: Item = {
    id,
    key: source.key,
    name: source.name,
    kind: source.kind ?? "money",
    minus: source.minus ?? false,
    needsPrice: source.needsPrice ?? false,
    level,
    bold:
      Boolean(section.statement) &&
      (level === 0 || Boolean(source.children) || source.key === "net_profit"),
    parent: parent?.id ?? null,
    children: [],
    order: ITEMS.size,
  };
  parent?.children.push(id);
  ITEMS.set(id, item);
  SECTION_ITEMS[section.id].push(item);
  for (const child of source.children ?? []) addItem(section, child, top ?? id, item);
}

for (const section of SECTIONS) {
  SECTION_ITEMS[section.id] = [];
  for (const source of section.lines) addItem(section, source, null, null);
}
