// สร้างไฟล์ migration จากไฟล์ CSV ในโฟลเดอร์ data/
import { readFileSync, writeFileSync } from "node:fs";
import {
  COMPANIES,
  DIVIDENDS,
  QUARTERLY,
  parseCsv,
  validateCompanies,
  validateDividends,
  validateQuarterly,
} from "./financial-data.mjs";

const toSql = (value) => {
  if (value === null) return "null";
  return typeof value === "number" ? String(value) : `'${value}'`;
};

/** เพิ่มแถวใหม่ หรือปรับค่าถ้ามีแถวนั้นอยู่แล้ว */
function upsert({ table, columns, key }, rows) {
  const values = rows
    .map((row) => `  (${columns.map((name) => toSql(row[name])).join(", ")})`)
    .join(",\n");
  const updates = columns
    .filter((name) => !key.includes(name))
    .map((name) => `  ${name} = excluded.${name}`)
    .join(",\n");
  return `insert into public.${table} (${columns.join(", ")}) values
${values}
on conflict (${key.join(", ")}) do update set
${updates};
`;
}

const load = (dataset) => parseCsv(readFileSync(dataset.file, "utf8"), dataset);
const companies = load(COMPANIES);
const quarterly = load(QUARTERLY);
const dividends = load(DIVIDENDS);

const problems = [
  ...validateCompanies(companies),
  ...validateQuarterly(quarterly, companies),
  ...validateDividends(dividends, companies),
];
if (problems.length > 0) {
  console.error(`พบปัญหา ${problems.length} จุด จึงยังไม่สร้างไฟล์:`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}

const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const path = `supabase/migrations/${timestamp}_load_financial_data.sql`;
writeFileSync(
  path,
  `-- สร้างจากไฟล์ใน data/ ด้วย npm run data:migration ห้ามแก้ด้วยมือ
${upsert(COMPANIES, companies)}
${upsert(QUARTERLY, quarterly)}
${upsert(DIVIDENDS, dividends)}`,
);
console.log(`สร้าง ${path} แล้ว`);
console.log(
  `บริษัท ${companies.length} แถว, งบรายไตรมาส ${quarterly.length} แถว, เงินปันผล ${dividends.length} แถว`,
);
