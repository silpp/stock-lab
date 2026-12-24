// อ่านและตรวจไฟล์ข้อมูลในโฟลเดอร์ data/

export const COMPANIES = {
  file: "data/companies.csv",
  table: "companies",
  key: ["company_id"],
  text: ["symbol", "name_th", "business"],
  columns: ["company_id", "symbol", "name_th", "business"],
};

export const QUARTERLY = {
  file: "data/quarterly_results.csv",
  table: "quarterly_results",
  key: ["company_id", "fiscal_year", "quarter"],
  text: ["filed_on"],
  columns: [
    "company_id", "fiscal_year", "quarter",
    // งบกำไรขาดทุน
    "sales_revenue", "other_income", "total_revenue",
    "cost_of_sales", "sga", "other_gains", "associates_profit",
    "finance_cost", "profit_before_tax", "profit_total",
    "net_profit", "eps",
    // งบกระแสเงินสด
    "depreciation", "operating_cash_flow", "investing_cash_flow",
    "financing_cash_flow", "capex", "lease_payments",
    "dividends_paid", "perpetual_interest",
    // งบฐานะการเงิน
    "cash", "receivables", "inventories", "current_assets",
    "ppe", "right_of_use", "goodwill", "intangible_assets",
    "total_assets", "payables", "current_liabilities",
    "total_liabilities", "short_term_debt", "long_term_debt",
    "lease_liabilities", "retained_earnings", "perpetual_bonds",
    "equity_owners", "total_equity", "shares_outstanding",
    "filed_on",
  ],
};

export const DIVIDENDS = {
  file: "data/dividends.csv",
  table: "dividends",
  key: ["company_id", "ex_date"],
  text: ["ex_date", "payment_date", "profit_period_end"],
  columns: [
    "company_id", "ex_date", "payment_date", "profit_period_end",
    "dividend_per_share",
  ],
};

/** คอลัมน์ที่เป็นทศนิยมได้ นอกนั้นต้องเป็นจำนวนเต็ม */
const DECIMALS = ["eps"];

/** ยอมให้ต่างจากการปัดเศษได้ไม่เกิน 10,000 บาท */
const ROUNDING = 10_000;

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** แปลงข้อความ CSV เป็นรายการข้อมูล ช่องว่างจะกลายเป็น null */
export function parseCsv(text, dataset) {
  const { columns } = dataset;
  const [header, ...lines] = text.trim().split(/\r?\n/);
  if (header !== columns.join(",")) {
    throw new Error(`${dataset.file}: ชื่อคอลัมน์ในบรรทัดแรกไม่ตรงกับที่กำหนด`);
  }
  return lines.map((line, i) => {
    const cells = line.split(",").map((cell) => cell.trim());
    if (cells.length !== columns.length) {
      throw new Error(
        `${dataset.file} บรรทัด ${i + 2}: มี ${cells.length} ช่อง แต่ต้องมี ${columns.length} ช่อง`,
      );
    }
    return Object.fromEntries(
      columns.map((name, c) => {
        if (dataset.text.includes(name)) return [name, cells[c]];
        return [name, cells[c] === "" ? null : Number(cells[c])];
      }),
    );
  });
}

/** ตรวจรายชื่อบริษัท คืนรายการปัญหา ถ้าไม่มีปัญหาจะได้รายการว่าง */
export function validateCompanies(rows) {
  const problems = [];
  const ids = new Set();
  const symbols = new Set();

  for (const row of rows) {
    const report = (message) => problems.push(`${row.symbol}: ${message}`);

    if (!Number.isInteger(row.company_id) || row.company_id < 1) {
      report("company_id ต้องเป็นจำนวนเต็มตั้งแต่ 1");
    }
    // ตัวพิมพ์ใหญ่และตัวเลข เช่น CPALL, PR9
    if (!/^[A-Z0-9]+$/.test(row.symbol)) report("ชื่อหุ้นไม่ถูกต้อง");
    if (row.name_th === "" || row.business === "") report("ต้องมีชื่อบริษัทและธุรกิจ");
    if (ids.has(row.company_id)) report("company_id ซ้ำ");
    if (symbols.has(row.symbol)) report("ชื่อหุ้นซ้ำ");
    ids.add(row.company_id);
    symbols.add(row.symbol);
  }
  return problems;
}

/** ชื่อหุ้นของแต่ละ company_id ใช้แสดงในข้อความแจ้งปัญหา */
const symbolsById = (companies) =>
  new Map(companies.map((company) => [company.company_id, company.symbol]));

/** ตรวจงบรายไตรมาส */
export function validateQuarterly(rows, companies) {
  const symbols = symbolsById(companies);
  const problems = [];
  const lastPosition = new Map();
  const lastAssets = new Map();

  for (const row of rows) {
    const name = symbols.get(row.company_id) ?? `company_id ${row.company_id}`;
    const report = (message) =>
      problems.push(`${name} ${row.quarter}Q${row.fiscal_year}: ${message}`);

    // a ต้องไม่เกิน b (ยอมให้ต่างจากการปัดเศษ)
    const notMoreThan = (a, b, message) => {
      if (a !== null && b !== null && a > b + ROUNDING) report(message);
    };

    if (!symbols.has(row.company_id)) report("ไม่มีเลขนี้ใน data/companies.csv");
    if (![1, 2, 3, 4].includes(row.quarter)) report("ไตรมาสต้องเป็น 1-4");
    if (!isDate(row.filed_on)) report("วันที่ต้องเป็น ปปปป-ดด-วว (ค.ศ.)");
    if (Object.values(row).some(Number.isNaN)) report("มีช่องที่ไม่ใช่ตัวเลข");
    for (const [name, value] of Object.entries(row)) {
      if (typeof value === "number" && !DECIMALS.includes(name) && value % 1 !== 0) {
        report(`${name} ต้องเป็นจำนวนเต็ม (หน่วยบาท)`);
      }
    }
    if (row.total_revenue === null || row.net_profit === null) {
      report("ต้องมีรายได้รวมและกำไรสุทธิ");
    }

    // สินทรัพย์ = หนี้สิน + ส่วนของผู้ถือหุ้น
    const { total_assets: a, total_liabilities: l, total_equity: e } = row;
    if (a !== null && l !== null && e !== null && Math.abs(a - l - e) > ROUNDING) {
      report(`งบดุลไม่ลงตัว ต่างกัน ${(a - l - e).toLocaleString()} บาท`);
    }

    // สินทรัพย์เปลี่ยนเกิน 100 เท่าในไตรมาสเดียว มักเกิดจากใส่พันบาทหรือล้านบาทแทนบาท
    const before = lastAssets.get(row.company_id);
    if (a && before && (a / before > 100 || before / a > 100)) {
      report("สินทรัพย์ต่างจากไตรมาสก่อนเกิน 100 เท่า น่าจะใส่ผิดหน่วย");
    }
    if (a) lastAssets.set(row.company_id, a);

    // ไล่จากรายได้ลงมาต้องได้กำไรก่อนภาษีพอดี
    const plus = ["sales_revenue", "other_income", "other_gains", "associates_profit"];
    const minus = ["cost_of_sales", "sga", "finance_cost", "profit_before_tax"];
    if ([...plus, ...minus].every((name) => row[name] !== null)) {
      const total = (names) => names.reduce((sum, name) => sum + row[name], 0);
      const gap = total(plus) - total(minus);
      if (Math.abs(gap) > ROUNDING) {
        report(`งบกำไรขาดทุนไม่ลงตัว ต่างกัน ${gap.toLocaleString()} บาท`);
      }
    }

    // ส่วนย่อยต้องไม่เกินยอดรวม
    notMoreThan(row.sales_revenue, row.total_revenue, "รายได้จากการขายมากกว่ารายได้รวม");
    notMoreThan(
      row.cash + row.receivables + row.inventories,
      row.current_assets,
      "เงินสด+ลูกหนี้+สินค้า มากกว่าสินทรัพย์หมุนเวียน",
    );
    notMoreThan(row.current_assets, a, "สินทรัพย์หมุนเวียนมากกว่าสินทรัพย์รวม");
    notMoreThan(
      row.current_assets + row.ppe + row.right_of_use + row.intangible_assets,
      a,
      "สินทรัพย์หมุนเวียน+ที่ดินอาคาร+สิทธิการใช้+ไม่มีตัวตน มากกว่าสินทรัพย์รวม",
    );
    notMoreThan(row.goodwill, row.intangible_assets, "ค่าความนิยมมากกว่าสินทรัพย์ไม่มีตัวตนรวม");
    notMoreThan(
      row.payables + row.short_term_debt,
      row.current_liabilities,
      "เจ้าหนี้+หนี้ระยะสั้น มากกว่าหนี้สินหมุนเวียน",
    );
    notMoreThan(
      row.short_term_debt + row.long_term_debt + row.lease_liabilities,
      l,
      "หนี้ที่มีดอกเบี้ยรวมสัญญาเช่า มากกว่าหนี้สินรวม",
    );

    // รายจ่ายเก็บเป็นเลขบวก
    for (const name of [
      "cost_of_sales", "sga", "finance_cost", "depreciation", "capex",
      "lease_payments", "dividends_paid", "perpetual_interest",
    ]) {
      if (row[name] !== null && row[name] < 0) report(`${name} ต้องไม่ติดลบ`);
    }

    // ไตรมาสของหุ้นเดียวกันต้องเรียงต่อกัน ไม่ซ้ำและไม่ข้าม
    const position = row.fiscal_year * 4 + row.quarter;
    const previous = lastPosition.get(row.company_id);
    if (previous !== undefined && position !== previous + 1) {
      report("ไตรมาสไม่ต่อเนื่องจากแถวก่อนหน้า");
    }
    lastPosition.set(row.company_id, position);
  }
  return problems;
}

/** ตรวจเงินปันผล */
export function validateDividends(rows, companies) {
  const symbols = symbolsById(companies);
  const problems = [];
  const seen = new Set();

  for (const row of rows) {
    const name = symbols.get(row.company_id) ?? `company_id ${row.company_id}`;
    const report = (message) => problems.push(`${name} XD ${row.ex_date}: ${message}`);
    const key = `${row.company_id} ${row.ex_date}`;

    if (!symbols.has(row.company_id)) report("ไม่มีเลขนี้ใน data/companies.csv");
    if (![row.ex_date, row.payment_date, row.profit_period_end].every(isDate)) {
      report("วันที่ต้องเป็น ปปปป-ดด-วว (ค.ศ.)");
    }
    if (!(row.dividend_per_share > 0)) report("เงินปันผลต้องมากกว่า 0");
    if (row.payment_date < row.ex_date) report("วันจ่ายเงินมาก่อนวัน XD");
    if (seen.has(key)) report("รายการซ้ำ");
    seen.add(key);
  }
  return problems;
}
