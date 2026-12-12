-- Leads da landing antes do checkout da Sinnu: guarda contato e origem (UTM, clique da Meta)
-- para o webhook ligar a venda ao anúncio. Só o servidor (service role) lê e grava.

create table if not exists public.lead_attribution (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null,
  name text,
  phone text,
  plan text,
  attribution jsonb not null default '{}'::jsonb,
  fbp text,
  ip text,
  user_agent text
);

create index if not exists lead_attribution_email_idx on public.lead_attribution (lower(email), created_at desc);

alter table public.lead_attribution enable row level security;
revoke all on public.lead_attribution from anon, authenticated;
