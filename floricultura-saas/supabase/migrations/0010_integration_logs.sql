-- Logs das integrações (RavOpero, Meta...) e quem pode vê-los (admins de integração da plataforma).
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.platform_admins enable row level security;
create policy platform_admins_self on public.platform_admins for select using (user_id = auth.uid());

create table if not exists public.integration_logs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  provider text not null,            -- 'ravopero'
  event text not null,               -- 'lead_checkout', 'lead_assinante'...
  status text not null check (status in ('success', 'error', 'skipped')),
  http_status int,
  lead_name text,
  lead_email text,
  lead_phone text,
  plan text,
  external_id text,                  -- id do negócio no CRM
  duration_ms int,
  error text,
  request jsonb,
  response jsonb
);
create index if not exists integration_logs_created_idx on public.integration_logs (created_at desc);
alter table public.integration_logs enable row level security;
-- só leitura, e só para admins de integração; gravação apenas pelo servidor (service role)
create policy integration_logs_admin_read on public.integration_logs for select
  using (exists (select 1 from public.platform_admins a where a.user_id = auth.uid()));

-- primeiro admin: o dono da plataforma
insert into public.platform_admins (user_id)
select id from auth.users where lower(email) = 'talys.oliveira@ravithub.com'
on conflict do nothing;
