insert into public.companies (symbol, name_th, business) values
  ('CPALL', 'บริษัท ซีพี ออลล์ จำกัด (มหาชน)', 'ร้านสะดวกซื้อและค้าส่งค้าปลีก'),
  ('MINT', 'บริษัท ไมเนอร์ อินเตอร์เนชั่นแนล จำกัด (มหาชน)', 'โรงแรมและร้านอาหาร'),
  ('BDMS', 'บริษัท กรุงเทพดุสิตเวชการ จำกัด (มหาชน)', 'โรงพยาบาลเอกชน')
on conflict (symbol) do update
  set name_th = excluded.name_th, business = excluded.business;

-- กำไรสุทธิส่วนของบริษัทใหญ่ จากแบบ F45 ที่บริษัทยื่นต่อ SET
insert into public.annual_results (symbol, fiscal_year, net_profit_mb, filed_on) values
  ('CPALL', 2021, 12985.5, '2022-02-24'),
  ('CPALL', 2022, 13271.7, '2023-02-23'),
  ('CPALL', 2023, 18482.1, '2024-02-23'),
  ('CPALL', 2024, 25345.8, '2025-02-25'),
  ('CPALL', 2025, 28206.1, '2026-02-25'),
  ('MINT', 2021, -13166.5, '2022-02-25'),
  ('MINT', 2022, 4286.4, '2023-02-23'),
  ('MINT', 2023, 5407.1, '2024-02-08'),
  ('MINT', 2024, 7750.2, '2025-02-14'),
  ('MINT', 2025, 9009.3, '2026-02-13'),
  ('BDMS', 2021, 7936.1, '2022-02-23'),
  ('BDMS', 2022, 12606.2, '2023-02-22'),
  ('BDMS', 2023, 14375.3, '2024-02-21'),
  ('BDMS', 2024, 15987.0, '2025-02-26'),
  ('BDMS', 2025, 15848.2, '2026-02-25')
on conflict (symbol, fiscal_year) do update
  set net_profit_mb = excluded.net_profit_mb, filed_on = excluded.filed_on;
