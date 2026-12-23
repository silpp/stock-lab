-- ตารางบริษัท
create table public.companies (
  symbol   text primary key,
  name_th  text not null,
  business text not null
);

-- ตารางกำไรสุทธิรายปี (หน่วย: ล้านบาท)
create table public.annual_results (
  symbol        text not null references public.companies (symbol),
  fiscal_year   integer not null check (fiscal_year between 2000 and 2100),
  net_profit_mb numeric(12, 1) not null,
  filed_on      date not null,
  primary key (symbol, fiscal_year)
);

-- เปิด RLS: ปิดทุกอย่างไว้ก่อน
alter table public.companies enable row level security;
alter table public.annual_results enable row level security;

-- อนุญาตให้ผู้เข้าเว็บ "อ่าน" ได้อย่างเดียว
grant select on public.companies, public.annual_results to anon;

create policy "Public can read companies"
  on public.companies for select to anon using (true);

create policy "Public can read annual results"
  on public.annual_results for select to anon using (true);
