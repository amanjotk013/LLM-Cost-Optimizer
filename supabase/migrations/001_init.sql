-- TokenDiet initial schema: reports and leads with Row-Level Security
create extension if not exists pgcrypto;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  lines jsonb not null,
  result jsonb not null,
  price_version text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports(id) on delete set null,
  email text not null,
  company text,
  role text,
  spend_band text,
  intent text not null default 'report_link',
  created_at timestamptz not null default now()
);

create index if not exists idx_leads_report_id on public.leads(report_id);
create index if not exists idx_reports_created_at on public.reports(created_at desc);

alter table public.reports enable row level security;
alter table public.leads enable row level security;

-- Public reads may only read report snapshots; leads are strictly service-role only.
drop policy if exists "Public read access on reports" on public.reports;
create policy "Public read access on reports"
  on public.reports
  for select
  to anon, authenticated
  using (true);
