-- ส่วนที่ 1: เปลี่ยนตารางจาก Part 1 ให้เชื่อมกันด้วย company_id

-- ให้เลขประจำตัวกับบริษัทที่มีอยู่ (ต้องตรงกับ data/companies.csv)
alter table public.companies add column company_id integer;
update public.companies set company_id = 1 where symbol = 'CPALL';
update public.companies set company_id = 2 where symbol = 'MINT';
update public.companies set company_id = 3 where symbol = 'BDMS';

-- เติมเลขให้กำไรรายปี โดยดูจากชื่อย่อ
alter table public.annual_results add column company_id integer;
update public.annual_results as a
  set company_id = c.company_id
  from public.companies as c
  where c.symbol = a.symbol;

-- เลิกใช้ symbol ในตารางกำไรรายปี (key เดิมที่ใช้ symbol จะถูกลบตามไปด้วย)
alter table public.annual_results drop column symbol;

-- company_id เป็น key หลัก ส่วน symbol เปลี่ยนได้ แต่ห้ามซ้ำกัน
alter table public.companies
  drop constraint companies_pkey,
  add primary key (company_id),
  add unique (symbol);

alter table public.annual_results
  add primary key (company_id, fiscal_year),
  add foreign key (company_id) references public.companies (company_id);

-- กำไรรายปีหน่วยบาท (คอลัมน์เดิม net_profit_mb เป็นล้านบาท)
-- เก็บคอลัมน์เดิมไว้ก่อน เพราะเว็บปัจจุบันยังอ่านอยู่ จะลบในขั้นที่ 5
alter table public.annual_results add column net_profit bigint;
alter table public.annual_results alter column net_profit_mb drop not null;

-- ส่วนที่ 2: สร้างตารางใหม่

-- งบการเงินรวมรายไตรมาส เก็บเฉพาะตัวเลขดิบ ส่วนอัตราส่วนคำนวณในโค้ด
-- หน่วย: บาทเต็มจำนวน ยกเว้น eps = บาทต่อหุ้น และ shares_outstanding = จำนวนหุ้น
create table public.quarterly_results (
  company_id   integer not null references public.companies (company_id),
  fiscal_year  integer not null check (fiscal_year between 2000 and 2100),
  quarter      integer not null check (quarter between 1 and 4),

  -- งบกำไรขาดทุน (เฉพาะไตรมาส)
  sales_revenue     bigint,
  other_income      bigint,
  total_revenue     bigint not null,
  cost_of_sales     bigint,
  sga               bigint,
  other_gains       bigint,
  associates_profit bigint,
  finance_cost      bigint,
  profit_before_tax bigint,
  profit_total      bigint,
  net_profit        bigint not null,
  eps               numeric(10, 3),

  -- งบกระแสเงินสด (เฉพาะไตรมาส)
  depreciation        bigint,
  operating_cash_flow bigint,
  investing_cash_flow bigint,
  financing_cash_flow bigint,
  capex               bigint,
  lease_payments      bigint,
  dividends_paid      bigint,
  perpetual_interest  bigint,

  -- งบฐานะการเงิน (ณ วันสิ้นไตรมาส)
  cash                bigint,
  receivables         bigint,
  inventories         bigint,
  current_assets      bigint,
  ppe                 bigint,
  right_of_use        bigint,
  goodwill            bigint,
  intangible_assets   bigint,
  total_assets        bigint,
  payables            bigint,
  current_liabilities bigint,
  total_liabilities   bigint,
  short_term_debt     bigint,
  long_term_debt      bigint,
  lease_liabilities   bigint,
  retained_earnings   bigint,
  perpetual_bonds     bigint,
  equity_owners       bigint,
  total_equity        bigint,
  shares_outstanding   bigint,

  filed_on date not null,
  primary key (company_id, fiscal_year, quarter)
);

-- เงินปันผลแต่ละครั้ง
create table public.dividends (
  company_id         integer not null references public.companies (company_id),
  ex_date            date not null,
  payment_date       date not null,
  profit_period_end  date not null,
  dividend_per_share numeric(10, 4) not null check (dividend_per_share > 0),
  primary key (company_id, ex_date)
);

alter table public.quarterly_results enable row level security;
alter table public.dividends enable row level security;

grant select on public.quarterly_results, public.dividends to anon;

create policy "Public can read quarterly results"
  on public.quarterly_results for select to anon using (true);

create policy "Public can read dividends"
  on public.dividends for select to anon using (true);
