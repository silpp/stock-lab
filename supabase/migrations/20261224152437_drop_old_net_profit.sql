alter table public.annual_results alter column net_profit set not null;
alter table public.annual_results drop column net_profit_mb;