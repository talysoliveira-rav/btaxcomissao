-- Endurecimento após o teste de invasão:
-- 1) track_event (público) ganha um teto por floricultura: no máximo 600 eventos por minuto e 20 mil por dia.
--    Impede que alguém infle as métricas ou encha o banco chamando a função em loop.
-- 2) helper de formatação de telefone não precisa ser chamado pela API.

create index if not exists storefront_events_org_created_idx on public.storefront_events (org_id, created_at desc);

create or replace function public.track_event(p_slug text, p_kind text, p_product uuid default null, p_selection text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_org uuid; v_sel uuid; v_prod uuid;
begin
  if p_kind not in ('view_store', 'view_product', 'view_selection', 'click_whatsapp') then return; end if;
  if p_slug is null or length(p_slug) > 40 or (p_selection is not null and length(p_selection) > 16) then return; end if;
  select id into v_org from organizations where slug = p_slug and storefront_enabled;
  if v_org is null then return; end if;
  -- teto anti-abuso
  if (select count(*) from storefront_events where org_id = v_org and created_at > now() - interval '1 minute') >= 600 then return; end if;
  if (select count(*) from storefront_events where org_id = v_org and day = sp_today()) >= 20000 then return; end if;
  if p_product is not null then
    select id into v_prod from products where id = p_product and org_id = v_org;
  end if;
  if p_selection is not null then
    select id into v_sel from selections where code = p_selection and org_id = v_org;
  end if;
  insert into storefront_events (org_id, kind, product_id, selection_id) values (v_org, p_kind, v_prod, v_sel);
end $$;

revoke execute on function public.format_br_phone(text) from authenticated;
