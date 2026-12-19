-- Montador de buquê da vitrine pública.
-- Cliente monta o buquê na vitrine; a loja recebe uma solicitação e, ao confirmar, vira um pedido normal.
-- Preço, desconto da Flor do dia, estoque e limites são calculados AQUI (servidor), nunca no navegador.

-- ---------------------------------------------------------------------
-- Cadastro: insumos que aparecem no montador
-- ---------------------------------------------------------------------
alter table public.supplies
  add column if not exists in_builder boolean not null default false,
  add column if not exists builder_kind text check (builder_kind in ('flor', 'folhagem')),
  add column if not exists sale_price numeric(10,2) check (sale_price is null or (sale_price >= 0 and sale_price <= 100000));

-- até 3 fotos recortadas por insumo (frente, virada à esquerda, virada à direita)
create table if not exists public.supply_photos (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  supply_id uuid not null references public.supplies(id) on delete cascade,
  variant smallint not null check (variant between 0 and 2),
  url text not null check (char_length(url) <= 500),
  created_at timestamptz not null default now(),
  unique (supply_id, variant)
);
alter table public.supply_photos enable row level security;
drop policy if exists supply_photos_all on public.supply_photos;
create policy supply_photos_all on public.supply_photos for all using (public.is_member(org_id)) with check (public.is_member(org_id));

-- Configuração da loja (ligado, taxa, limites, papéis, laços, acompanhamentos, desconto da Flor do dia)
alter table public.organizations add column if not exists builder_config jsonb not null default '{}'::jsonb;

-- ---------------------------------------------------------------------
-- Solicitações de buquê
-- ---------------------------------------------------------------------
create table if not exists public.bouquet_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{10}$'),
  status text not null default 'nova' check (status in ('nova', 'confirmada', 'recusada')),
  shape text not null check (shape in ('classico', 'redondo', 'coracao')),
  paper text, ribbon text,
  addons jsonb not null default '[]'::jsonb,         -- [{id,label,price}]
  layout jsonb not null default '[]'::jsonb,         -- ordem das hastes (para desenhar igual em qualquer tela)
  -- dados do cliente (nunca expostos pelo link público)
  customer_name text not null check (char_length(customer_name) between 2 and 120),
  customer_phone text not null check (customer_phone ~ '^\(\d{2}\) \d{4,5}-\d{4}$'),
  fulfillment text not null check (fulfillment in ('retirada', 'entrega')),
  delivery_date date not null,
  region_label text check (char_length(region_label) <= 120),
  address text check (char_length(address) <= 300),
  card_message text check (char_length(card_message) <= 400),
  -- valores calculados no servidor
  flowers_total numeric(10,2) not null default 0,
  discount_total numeric(10,2) not null default 0,
  addons_total numeric(10,2) not null default 0,
  assembly_fee numeric(10,2) not null default 0,
  delivery_fee numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  final_value numeric(10,2),                          -- valor ajustado pela loja
  order_id uuid references public.orders(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists bouquet_requests_org_idx on public.bouquet_requests (org_id, created_at desc);
alter table public.bouquet_requests enable row level security;
drop policy if exists bouquet_requests_select on public.bouquet_requests;
create policy bouquet_requests_select on public.bouquet_requests for select using (public.is_member(org_id));
drop policy if exists bouquet_requests_update on public.bouquet_requests;
create policy bouquet_requests_update on public.bouquet_requests for update using (public.is_member(org_id)) with check (public.is_member(org_id));
-- inserção só pela função submit_bouquet (abaixo)

create table if not exists public.bouquet_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  bouquet_id uuid not null references public.bouquet_requests(id) on delete cascade,
  supply_id uuid not null references public.supplies(id) on delete restrict,
  quantity integer not null check (quantity between 1 and 200),
  unit_price numeric(10,2) not null,
  discounted_qty integer not null default 0 check (discounted_qty >= 0),
  unique (bouquet_id, supply_id)
);
alter table public.bouquet_items enable row level security;
drop policy if exists bouquet_items_select on public.bouquet_items;
create policy bouquet_items_select on public.bouquet_items for select using (public.is_member(org_id));

-- O pedido criado a partir do buquê aponta para ele (a ficha técnica do buquê entra na baixa)
alter table public.orders add column if not exists bouquet_id uuid references public.bouquet_requests(id) on delete set null;

-- ---------------------------------------------------------------------
-- Baixa de estoque: ficha dos produtos + ficha do buquê, no mesmo gatilho e uma única vez
-- ---------------------------------------------------------------------
create or replace function public.on_order_status_change()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    insert into order_status_history (org_id, order_id, from_status, to_status)
      values (new.org_id, new.id, old.status, new.status);

    -- Ao entrar em produção (ou além), consome os insumos da ficha técnica (produtos e buquê montado)
    if new.status in ('em_producao', 'pronto', 'em_rota', 'entregue') and not old.stock_consumed then
      insert into stock_movements (org_id, supply_id, type, quantity, order_id, reason)
      select new.org_id, x.supply_id, 'consumo_pedido', -sum(x.qty), new.id, 'Pedido #' || new.number
      from (
        select pc.supply_id, pc.quantity * oi.quantity as qty
        from order_items oi join product_components pc on pc.product_id = oi.product_id
        where oi.order_id = new.id
        union all
        select bi.supply_id, bi.quantity::numeric
        from bouquet_items bi
        where new.bouquet_id is not null and bi.bouquet_id = new.bouquet_id
      ) x
      group by x.supply_id;
      new.stock_consumed := true;
    end if;

    -- Cancelado depois de consumir: devolve ao estoque
    if new.status = 'cancelado' and old.stock_consumed then
      insert into stock_movements (org_id, supply_id, type, quantity, order_id, reason)
      select new.org_id, supply_id, 'estorno_pedido', -sum(quantity), new.id,
             'Cancelamento do pedido #' || new.number
      from stock_movements
      where order_id = new.id and type = 'consumo_pedido'
      group by supply_id;
      new.stock_consumed := false;
    end if;

    if new.status = 'entregue' and new.delivered_at is null then
      new.delivered_at := now();
    end if;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Disponibilidade pública por insumo (sem lotes vencidos; Flor do dia = lotes que vencem hoje/amanhã)
-- ---------------------------------------------------------------------
create or replace function public.builder_stock(p_org uuid)
returns table (supply_id uuid, available integer, fresh_qty integer)
language sql stable security definer set search_path = public as $$
  select s.id,
         greatest(0, floor(least(s.quantity, coalesce(b.live, 0))))::int,
         greatest(0, floor(least(s.quantity, coalesce(b.live, 0), coalesce(b.fresh, 0))))::int
  from supplies s
  left join lateral (
    select sum(remaining) filter (where expires_at is null or expires_at >= sp_today()) as live,
           sum(remaining) filter (where expires_at between sp_today() and sp_today() + 1) as fresh
    from supply_batches where supply_id = s.id and remaining > 0
  ) b on true
  where s.org_id = p_org and s.active and s.in_builder and s.builder_kind is not null and coalesce(s.sale_price, 0) > 0;
$$;
revoke execute on function public.builder_stock(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Leitura pública do montador (só campos públicos: nada de validade, custo ou margem)
-- ---------------------------------------------------------------------
create or replace function public.public_builder(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'store', jsonb_build_object(
      'name', o.name, 'slug', o.slug, 'whatsapp', coalesce(o.whatsapp, o.phone), 'logo_url', o.logo_url,
      'delivery_regions', o.delivery_regions, 'delivery_fee', o.delivery_fee_default, 'business_hours', o.business_hours
    ),
    'config', jsonb_build_object(
      'assembly_fee', coalesce((o.builder_config->>'assembly_fee')::numeric, 0),
      'min_flowers', coalesce((o.builder_config->>'min_flowers')::int, 3),
      'max_flowers', coalesce((o.builder_config->>'max_flowers')::int, 40),
      'day_discount_pct', coalesce((o.builder_config->>'day_discount_pct')::numeric, 0),
      'papers', coalesce(o.builder_config->'papers', '[]'::jsonb),
      'ribbons', coalesce(o.builder_config->'ribbons', '[]'::jsonb),
      'addons', coalesce(o.builder_config->'addons', '[]'::jsonb)
    ),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'kind', s.builder_kind, 'price', s.sale_price,
        'available', st.available, 'day_qty', st.fresh_qty,
        'photos', coalesce((select jsonb_agg(p.url order by p.variant) from supply_photos p where p.supply_id = s.id), '[]'::jsonb)
      ) order by s.builder_kind, s.name)
      from supplies s join public.builder_stock(o.id) st on st.supply_id = s.id
      where st.available > 0
    ), '[]'::jsonb)
  )
  from organizations o
  where o.slug = p_slug and o.storefront_enabled and coalesce((o.builder_config->>'enabled')::boolean, false);
$$;

-- Link público do buquê: composição e valor estimado. Sem nome, telefone, endereço ou cartão.
create or replace function public.public_bouquet(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'store', jsonb_build_object('name', o.name, 'slug', o.slug, 'whatsapp', coalesce(o.whatsapp, o.phone), 'logo_url', o.logo_url),
    'bouquet', jsonb_build_object(
      'code', b.code, 'shape', b.shape, 'paper', b.paper, 'ribbon', b.ribbon, 'layout', b.layout,
      'addons', (select coalesce(jsonb_agg(a->>'label'), '[]'::jsonb) from jsonb_array_elements(b.addons) a),
      'total', coalesce(b.final_value, b.total), 'created_at', b.created_at
    ),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'kind', s.builder_kind, 'quantity', bi.quantity,
        'photos', coalesce((select jsonb_agg(p.url order by p.variant) from supply_photos p where p.supply_id = s.id), '[]'::jsonb)
      ) order by s.builder_kind, s.name)
      from bouquet_items bi join supplies s on s.id = bi.supply_id
      where bi.bouquet_id = b.id
    ), '[]'::jsonb)
  )
  from bouquet_requests b join organizations o on o.id = b.org_id
  where b.code = p_code and o.storefront_enabled;
$$;

-- ---------------------------------------------------------------------
-- Envio do buquê pelo cliente. Recalcula tudo e grava. Erros devolvem um código legível.
-- p_payload: {items:[{id,qty}], shape, paper, ribbon, addons:[id], layout:[id...],
--             name, phone, fulfillment, date, region, address, card}
-- ---------------------------------------------------------------------
create or replace function public.submit_bouquet(p_slug text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o organizations%rowtype;
  cfg jsonb;
  v_flowers int := 0;
  v_flowers_total numeric := 0;
  v_discount numeric := 0;
  v_addons_total numeric := 0;
  v_addons jsonb := '[]'::jsonb;
  v_pct numeric;
  v_fee numeric;
  v_delivery numeric := 0;
  v_id uuid := gen_random_uuid();
  v_code text;
  it record;
  st record;
  v_price numeric;
  v_disc int;
  v_phone text := p_payload->>'phone';
  v_date date;
  v_layout jsonb;
begin
  select * into o from organizations where slug = p_slug and storefront_enabled;
  if not found or not coalesce((o.builder_config->>'enabled')::boolean, false) then
    raise exception 'store_unavailable';
  end if;
  cfg := o.builder_config;
  v_pct := least(90, greatest(0, coalesce((cfg->>'day_discount_pct')::numeric, 0)));
  v_fee := greatest(0, coalesce((cfg->>'assembly_fee')::numeric, 0));

  -- anti-spam: 20 solicitações por loja a cada 10 min; 5 por telefone por hora
  if (select count(*) from bouquet_requests where org_id = o.id and created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'rate_limited';
  end if;
  if (select count(*) from bouquet_requests where org_id = o.id and customer_phone = v_phone and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited';
  end if;

  if jsonb_typeof(p_payload->'items') <> 'array' or jsonb_array_length(p_payload->'items') = 0 or jsonb_array_length(p_payload->'items') > 30 then
    raise exception 'invalid_items';
  end if;
  begin
    v_date := (p_payload->>'date')::date;
  exception when others then raise exception 'invalid_date';
  end;
  if v_date is null or v_date < sp_today() or v_date > sp_today() + 60 then raise exception 'invalid_date'; end if;

  -- código do link: 10 caracteres aleatórios, não sequenciais
  loop
    v_code := lower(substr(translate(encode(extensions.gen_random_bytes(12), 'base64'), '+/=', ''), 1, 10));
    exit when v_code ~ '^[a-z0-9]{10}$' and not exists (select 1 from bouquet_requests where code = v_code);
  end loop;

  insert into bouquet_requests (id, org_id, code, shape, paper, ribbon, customer_name, customer_phone, fulfillment,
                                delivery_date, region_label, address, card_message)
  values (v_id, o.id, v_code, p_payload->>'shape', left(p_payload->>'paper', 60), left(p_payload->>'ribbon', 60),
          btrim(p_payload->>'name'), v_phone, p_payload->>'fulfillment', v_date,
          nullif(left(btrim(coalesce(p_payload->>'region', '')), 120), ''),
          nullif(left(btrim(coalesce(p_payload->>'address', '')), 300), ''),
          nullif(left(btrim(coalesce(p_payload->>'card', '')), 400), ''));

  for it in
    select (e->>'id')::uuid as supply_id, sum((e->>'qty')::int) as qty
    from jsonb_array_elements(p_payload->'items') e
    group by 1
  loop
    if it.qty is null or it.qty < 1 then raise exception 'invalid_items'; end if;
    select s.sale_price, s.builder_kind, x.available, x.fresh_qty into st
    from supplies s join builder_stock(o.id) x on x.supply_id = s.id
    where s.id = it.supply_id and s.org_id = o.id;           -- isolamento: insumo precisa ser desta loja
    if not found then raise exception 'item_unavailable'; end if;
    if it.qty > st.available then raise exception 'out_of_stock'; end if;
    v_price := st.sale_price;
    v_disc := case when v_pct > 0 then least(it.qty, st.fresh_qty) else 0 end;
    v_flowers_total := v_flowers_total + it.qty * v_price;
    v_discount := v_discount + round(v_disc * v_price * v_pct / 100, 2);
    if st.builder_kind = 'flor' then v_flowers := v_flowers + it.qty; end if;
    insert into bouquet_items (org_id, bouquet_id, supply_id, quantity, unit_price, discounted_qty)
    values (o.id, v_id, it.supply_id, it.qty, v_price, v_disc);
  end loop;

  if v_flowers < coalesce((cfg->>'min_flowers')::int, 3) then raise exception 'too_few'; end if;
  if v_flowers > coalesce((cfg->>'max_flowers')::int, 40) then raise exception 'too_many'; end if;

  -- acompanhamentos: preço sempre da configuração da loja
  select coalesce(jsonb_agg(a), '[]'::jsonb), coalesce(sum((a->>'price')::numeric), 0) into v_addons, v_addons_total
  from jsonb_array_elements(coalesce(cfg->'addons', '[]'::jsonb)) a
  where a->>'id' in (select jsonb_array_elements_text(coalesce(p_payload->'addons', '[]'::jsonb)));

  if p_payload->>'fulfillment' = 'entrega' then
    if coalesce(btrim(p_payload->>'address'), '') = '' then raise exception 'address_required'; end if;
    v_delivery := greatest(0, coalesce(o.delivery_fee_default, 0));
  end if;

  -- ordem das hastes: só ids que estão no buquê, no máximo 200
  select coalesce(jsonb_agg(e), '[]'::jsonb) into v_layout
  from (select e from jsonb_array_elements_text(coalesce(p_payload->'layout', '[]'::jsonb)) e
        where e::uuid in (select supply_id from bouquet_items where bouquet_id = v_id) limit 200) l;

  update bouquet_requests set
    layout = v_layout, addons = v_addons,
    flowers_total = v_flowers_total, discount_total = v_discount, addons_total = v_addons_total,
    assembly_fee = v_fee, delivery_fee = v_delivery,
    total = v_flowers_total - v_discount + v_addons_total + v_fee + v_delivery
  where id = v_id;

  return (select jsonb_build_object('code', code, 'total', total, 'discount', discount_total, 'delivery_fee', delivery_fee)
          from bouquet_requests where id = v_id);
end $$;

grant execute on function public.public_builder(text), public.public_bouquet(text), public.submit_bouquet(text, jsonb) to anon, authenticated;

-- Vitrine: avisa se o montador está ligado (para mostrar o botão "Monte seu buquê")
create or replace function public.public_store(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'store', jsonb_build_object(
      'id', o.id, 'name', o.name, 'slug', o.slug, 'tagline', o.tagline,
      'description', o.store_description, 'whatsapp', coalesce(o.whatsapp, o.phone),
      'instagram', o.instagram, 'opening_hours', o.opening_hours, 'delivery_area', o.delivery_area,
      'business_hours', o.business_hours, 'delivery_regions', o.delivery_regions,
      'address', o.address, 'logo_url', o.logo_url, 'cover_url', o.cover_url,
      'builder_enabled', coalesce((o.builder_config->>'enabled')::boolean, false)
    ),
    'products', coalesce((
      select jsonb_agg(product_public_json(p) order by p.featured desc, p.sort_order, p.name)
      from products p
      where p.org_id = o.id and p.active and p.show_in_store
    ), '[]'::jsonb)
  )
  from organizations o
  where o.slug = p_slug and o.storefront_enabled;
$$;

-- ---------------------------------------------------------------------
-- Painel: confirmar solicitação → pedido normal (estoque reconferido na hora)
-- ---------------------------------------------------------------------
create or replace function public.confirm_bouquet(p_id uuid, p_value numeric default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  r bouquet_requests%rowtype;
  v_value numeric(10,2);
  v_customer uuid;
  v_order uuid;
  v_short text;
begin
  select * into r from bouquet_requests where id = p_id for update;
  if not found or not is_member(r.org_id) then raise exception 'not_found'; end if;
  if r.status <> 'nova' then raise exception 'already_decided'; end if;

  -- reconfere estoque (bloqueia os insumos para evitar corrida entre confirmações)
  select string_agg(s.name, ', ') into v_short
  from bouquet_items i
  join supplies s on s.id = i.supply_id
  left join public.builder_stock(r.org_id) st on st.supply_id = i.supply_id
  where i.bouquet_id = r.id and i.quantity > least(s.quantity, coalesce(st.available, s.quantity));
  if v_short is not null then raise exception 'out_of_stock: %', v_short; end if;
  perform 1 from supplies where id in (select supply_id from bouquet_items where bouquet_id = r.id) for update;

  v_value := round(coalesce(p_value, r.final_value, r.total), 2);
  if v_value < r.delivery_fee or v_value > 100000 then raise exception 'invalid_value'; end if;

  select id into v_customer from customers where org_id = r.org_id and phone = r.customer_phone order by created_at limit 1;
  if v_customer is null then
    insert into customers (org_id, name, phone) values (r.org_id, r.customer_name, r.customer_phone) returning id into v_customer;
  end if;

  insert into orders (org_id, customer_id, status, fulfillment, channel, delivery_date, recipient_name, recipient_phone,
                      address_street, address_neighborhood, card_message, delivery_fee, bouquet_id, internal_notes)
  values (r.org_id, v_customer, 'confirmado', r.fulfillment::fulfillment_type, 'site', r.delivery_date, r.customer_name, r.customer_phone,
          r.address, r.region_label, r.card_message, r.delivery_fee, r.id, 'Buquê montado na vitrine #' || r.code)
  returning id into v_order;

  insert into order_items (org_id, order_id, description, quantity, unit_price)
  values (r.org_id, v_order, 'Buquê montado #' || r.code, 1, v_value - r.delivery_fee);

  update bouquet_requests set status = 'confirmada', final_value = v_value, order_id = v_order, decided_at = now() where id = r.id;
  return v_order;
end $$;
revoke execute on function public.confirm_bouquet(uuid, numeric) from public, anon;
grant execute on function public.confirm_bouquet(uuid, numeric) to authenticated;
