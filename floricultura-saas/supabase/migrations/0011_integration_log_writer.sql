-- Gravação de logs de integração sem service role: função protegida por segredo (hash em private.app_secrets).
-- O hash do segredo é inserido direto no banco (não fica no repositório); o valor fica em INTEGRATION_LOG_SECRET na Vercel.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.app_secrets (name text primary key, sha256 text not null);

create or replace function public.write_integration_log(p_secret text, p_row jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or encode(extensions.digest(p_secret, 'sha256'), 'hex') is distinct from
     (select sha256 from private.app_secrets where name = 'integration_log') then
    raise exception 'forbidden';
  end if;
  insert into public.integration_logs (provider, event, status, http_status, lead_name, lead_email, lead_phone, plan, external_id, duration_ms, error, request, response)
  values (
    left(coalesce(p_row->>'provider', 'ravopero'), 40), left(coalesce(p_row->>'event', '?'), 60),
    case when p_row->>'status' in ('success','error','skipped') then p_row->>'status' else 'error' end,
    nullif(p_row->>'http_status','')::int, left(p_row->>'lead_name', 200), left(p_row->>'lead_email', 320),
    left(p_row->>'lead_phone', 64), left(p_row->>'plan', 40), left(p_row->>'external_id', 100),
    nullif(p_row->>'duration_ms','')::int, left(p_row->>'error', 2000), p_row->'request', p_row->'response'
  );
end $$;
revoke all on function public.write_integration_log(text, jsonb) from public;
grant execute on function public.write_integration_log(text, jsonb) to anon, authenticated;
