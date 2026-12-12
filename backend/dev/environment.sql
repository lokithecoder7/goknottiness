-- DEVELOPMENT ONLY. Must not run in production.
create table if not exists public.gk_dev_marker (
  environment text primary key check(environment='development'),
  project_ref text not null check(project_ref='zxzudirblgbrafizmvha'),
  created_at timestamptz not null default now()
);
alter table public.gk_dev_marker enable row level security;
revoke all on table public.gk_dev_marker from public,anon,authenticated;
grant select on table public.gk_dev_marker to service_role;
insert into public.gk_dev_marker(environment,project_ref)
values ('development','zxzudirblgbrafizmvha')
on conflict(environment) do nothing;

create table if not exists public.gk_qa_baseline(
  sku text primary key references public.gk_stock(sku) on delete cascade,
  on_hand integer not null check(on_hand>=0),
  reviewed boolean not null
);
alter table public.gk_qa_baseline enable row level security;
revoke all on table public.gk_qa_baseline from public,anon,authenticated;
grant select on table public.gk_qa_baseline to service_role;
insert into public.gk_qa_baseline(sku,on_hand,reviewed)
select sku,on_hand,reviewed from public.gk_stock
on conflict(sku) do nothing;
