-- Testes do montador de buquê (rode num banco descartável com as migrações aplicadas).
-- Uso: psql -d banco_teste -v ON_ERROR_STOP=1 -f tests/sql/montador.sql   → termina com "MONTADOR: OK"
begin;
set search_path = public, extensions;
create or replace function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(cond, false) then raise exception 'FALHOU: %', msg; end if; raise notice 'ok - %', msg; end $$;
create or replace function pg_temp.err(sql text, expected text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'FALHOU: esperava erro %', expected;
exception when others then
  if sqlerrm not like '%' || expected || '%' then raise exception 'FALHOU: esperava %, veio %', expected, sqlerrm; end if;
  raise notice 'ok - recusou com %', expected;
end $$;

-- duas lojas
insert into organizations (id, name, slug, storefront_enabled, delivery_fee_default, builder_config) values
 ('00000000-0000-0000-0000-00000000000a', 'Loja A', 'loja-a', true, 15,
  '{"enabled":true,"assembly_fee":10,"min_flowers":3,"max_flowers":40,"day_discount_pct":30,
    "addons":[{"id":"cartao","label":"Cartão","price":5},{"id":"choc","label":"Chocolate","price":20}]}'),
 ('00000000-0000-0000-0000-00000000000b', 'Loja B', 'loja-b', true, 0, '{"enabled":true}');

-- Loja A: rosa (R$ 10), 12 hastes: 4 vencem amanhã, 8 em 5 dias, 3 vencidas (não contam)
insert into supplies (id, org_id, name, unit, quantity, cost, in_builder, builder_kind, sale_price) values
 ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'Rosa vermelha', 'haste', 15, 3, true, 'flor', 10),
 ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-00000000000a', 'Eucalipto', 'haste', 20, 1, true, 'folhagem', 4),
 ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 'Girassol B', 'haste', 50, 3, true, 'flor', 9);
insert into supply_batches (org_id, supply_id, quantity, remaining, expires_at) values
 ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 4, 4, sp_today() + 1),
 ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 8, 8, sp_today() + 5),
 ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 3, 3, sp_today() - 1),
 ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 20, 20, null),
 ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 50, 50, null);

-- público
select pg_temp.ok((public_builder('loja-a')->'items'->0->>'available')::int = 12, 'estoque vendável ignora lote vencido (12 de 15)');
select pg_temp.ok((public_builder('loja-a')->'items'->0->>'day_qty')::int = 4, 'Flor do dia = 4 hastes do lote que vence amanhã');
select pg_temp.ok(public_builder('loja-a')::text !~ '(expires|cost|"3\.00")', 'vitrine não expõe validade nem custo');
select pg_temp.ok(jsonb_array_length(public_builder('loja-a')->'items') = 2, 'loja A só vê os próprios insumos');

-- preço: 6 rosas (4 com 30% de desconto) + 2 eucaliptos + cartão + montagem + entrega
select pg_temp.ok(
  (submit_bouquet('loja-a', jsonb_build_object(
     'items', jsonb_build_array(jsonb_build_object('id','00000000-0000-0000-0000-0000000000a1','qty',6), jsonb_build_object('id','00000000-0000-0000-0000-0000000000a2','qty',2)),
     'shape','redondo','addons', jsonb_build_array('cartao','inexistente'),
     'layout', jsonb_build_array('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000b1'),
     'name','Ana Teste','phone','(41) 99968-9700','fulfillment','entrega','date', sp_today()+1,'address','Rua X, 1','card','Parabéns!'))->>'total')::numeric
  = 6*10 + 2*4 - round(4*10*0.30,2) + 5 + 10 + 15,
  'total = flores - desconto (só nas 4 do lote) + acompanhamento + montagem + entrega (R$ 86)');
select pg_temp.ok((select layout from bouquet_requests order by created_at desc limit 1) = '["00000000-0000-0000-0000-0000000000a1"]'::jsonb, 'layout descarta insumo de outra loja');
select pg_temp.ok((select discounted_qty from bouquet_items where supply_id='00000000-0000-0000-0000-0000000000a1' order by id limit 1) = 4, 'desconto só na quantidade dos lotes do dia');

-- recusas
select pg_temp.err($$select submit_bouquet('loja-a', '{"items":[{"id":"00000000-0000-0000-0000-0000000000a1","qty":13}],"shape":"classico","name":"Bia","phone":"(41) 99968-9701","fulfillment":"retirada","date":"$$ || sp_today() || $$"}')$$, 'out_of_stock');
select pg_temp.err($$select submit_bouquet('loja-a', '{"items":[{"id":"00000000-0000-0000-0000-0000000000b1","qty":3}],"shape":"classico","name":"Bia","phone":"(41) 99968-9701","fulfillment":"retirada","date":"$$ || sp_today() || $$"}')$$, 'item_unavailable');
select pg_temp.err($$select submit_bouquet('loja-a', '{"items":[{"id":"00000000-0000-0000-0000-0000000000a1","qty":2}],"shape":"classico","name":"Bia","phone":"(41) 99968-9701","fulfillment":"retirada","date":"$$ || sp_today() || $$"}')$$, 'too_few');
select pg_temp.err($$select submit_bouquet('loja-a', '{"items":[{"id":"00000000-0000-0000-0000-0000000000a1","qty":3}],"shape":"classico","name":"Bia","phone":"(41) 99968-9701","fulfillment":"entrega","date":"$$ || sp_today() || $$"}')$$, 'address_required');
select pg_temp.err($$select submit_bouquet('loja-a', '{"items":[{"id":"00000000-0000-0000-0000-0000000000a1","qty":3}],"shape":"classico","name":"Bia","phone":"(41) 99968-9701","fulfillment":"retirada","date":"2020-01-01"}')$$, 'invalid_date');

-- link público sem dados pessoais
select pg_temp.ok(public_bouquet((select code from bouquet_requests order by created_at desc limit 1))::text !~* '(Ana Teste|9968|Rua X|Parabéns)', 'link /b/ não expõe nome, telefone, endereço nem cartão');
select pg_temp.ok((select code from bouquet_requests order by created_at desc limit 1) ~ '^[a-z0-9]{10}$', 'código do link aleatório de 10 caracteres');

-- baixa e estorno pelo gatilho do pedido
insert into orders (id, org_id, fulfillment, delivery_date, bouquet_id)
values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', 'retirada', sp_today()+1, (select id from bouquet_requests order by created_at desc limit 1));
update orders set status = 'em_producao' where id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.ok((select quantity from supplies where id='00000000-0000-0000-0000-0000000000a1') = 9, 'em produção baixa 6 rosas (15 → 9)');
update orders set status = 'pronto' where id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.ok((select quantity from supplies where id='00000000-0000-0000-0000-0000000000a1') = 9, 'avançar de novo não baixa duas vezes');
update orders set status = 'cancelado' where id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.ok((select quantity from supplies where id='00000000-0000-0000-0000-0000000000a1') = 15, 'cancelar devolve ao estoque (9 → 15)');
select pg_temp.ok((select quantity from supplies where id='00000000-0000-0000-0000-0000000000a2') = 20, 'eucalipto também volta (20)');

-- RLS: membro da loja B não vê buquês da loja A
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000ee', 'b@teste.com');
insert into memberships (org_id, user_id, role) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000ee', 'owner');
grant select on bouquet_requests, bouquet_items to authenticated;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ee';
select pg_temp.ok((select count(*) from bouquet_requests) = 0, 'RLS: loja B não lê solicitações da loja A');
select pg_temp.ok((select count(*) from bouquet_items) = 0, 'RLS: loja B não lê fichas da loja A');
reset role;

-- confirmação no painel: reconfere estoque e vira pedido normal
insert into organizations (id,name,slug,storefront_enabled,builder_config) values ('00000000-0000-0000-0000-0000000000c0','C','loja-c',true,'{"enabled":true,"min_flowers":1}');
insert into supplies (id,org_id,name,unit,quantity,cost,in_builder,builder_kind,sale_price) values ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000c0','Rosa','haste',5,2,true,'flor',10);
insert into supply_batches (org_id,supply_id,quantity,remaining,expires_at) values ('00000000-0000-0000-0000-0000000000c0','00000000-0000-0000-0000-0000000000c1',5,5,sp_today()+5);
select submit_bouquet('loja-c', jsonb_build_object('items', jsonb_build_array(jsonb_build_object('id','00000000-0000-0000-0000-0000000000c1','qty',4)),'shape','classico','name','Ana','phone','(41) 99968-9701','fulfillment','retirada','date',sp_today()::text));
insert into auth.users (id,email) values ('00000000-0000-0000-0000-0000000000cc','c@t.com');
insert into memberships (org_id,user_id,role) values ('00000000-0000-0000-0000-0000000000c0','00000000-0000-0000-0000-0000000000cc','owner');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ee';
select pg_temp.err($$select confirm_bouquet((select id from bouquet_requests where org_id='00000000-0000-0000-0000-0000000000c0'), 50)$$, 'not_found');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000cc';
update supplies set quantity = 3 where id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.err($$select confirm_bouquet((select id from bouquet_requests where org_id='00000000-0000-0000-0000-0000000000c0'), 50)$$, 'out_of_stock');
update supplies set quantity = 5 where id = '00000000-0000-0000-0000-0000000000c1';
select confirm_bouquet((select id from bouquet_requests where org_id='00000000-0000-0000-0000-0000000000c0'), 50);
select pg_temp.ok((select total from orders where org_id='00000000-0000-0000-0000-0000000000c0') = 50, 'confirmar cria pedido com o valor ajustado (R$ 50)');
select pg_temp.err($$select confirm_bouquet((select id from bouquet_requests where org_id='00000000-0000-0000-0000-0000000000c0'), 50)$$, 'already_decided');
update orders set status = 'em_producao' where org_id = '00000000-0000-0000-0000-0000000000c0';
select pg_temp.ok((select quantity from supplies where id='00000000-0000-0000-0000-0000000000c1') = 1, 'pedido do buquê baixa a ficha (5 → 1)');

select 'MONTADOR: OK';
rollback;
