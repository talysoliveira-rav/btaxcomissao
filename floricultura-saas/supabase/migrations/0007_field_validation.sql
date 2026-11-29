-- Validação no banco (última linha de defesa, além do navegador e do servidor).
-- Telefones ficam sempre no formato "(41) 99968-9700"; CPF/CNPJ e CEP formatados; e-mail com formato válido.

create or replace function public.format_br_phone(p text) returns text
language plpgsql immutable set search_path = '' as $$
declare d text := regexp_replace(coalesce(p, ''), '\D', '', 'g');
begin
  if d = '' then return null; end if;
  if length(d) > 11 and left(d, 2) = '55' then d := substr(d, 3); end if;
  d := regexp_replace(d, '^0+', '');
  if length(d) = 11 then return '(' || substr(d,1,2) || ') ' || substr(d,3,5) || '-' || substr(d,8,4); end if;
  if length(d) = 10 then return '(' || substr(d,1,2) || ') ' || substr(d,3,4) || '-' || substr(d,7,4); end if;
  return p; -- não dá para corrigir: fica como está e a regra abaixo impede novos valores assim
end $$;

-- normaliza o que já existe
update public.organizations set phone = public.format_br_phone(phone) where phone is not null;
update public.organizations set whatsapp = public.format_br_phone(whatsapp) where whatsapp is not null;
update public.customers set phone = public.format_br_phone(phone) where phone is not null;
update public.drivers set phone = public.format_br_phone(phone) where phone is not null;
update public.orders set recipient_phone = public.format_br_phone(recipient_phone) where recipient_phone is not null;
update public.customers set email = lower(trim(email)) where email is not null;

-- regras (NOT VALID: valem para tudo que for gravado daqui em diante, sem travar dados antigos)
alter table public.organizations add constraint organizations_phone_format check (phone is null or phone ~ '^\(\d{2}\) \d{4,5}-\d{4}$') not valid;
alter table public.organizations add constraint organizations_whatsapp_format check (whatsapp is null or whatsapp ~ '^\(\d{2}\) \d{4,5}-\d{4}$') not valid;
alter table public.customers add constraint customers_phone_format check (phone is null or phone ~ '^\(\d{2}\) \d{4,5}-\d{4}$') not valid;
alter table public.drivers add constraint drivers_phone_format check (phone is null or phone ~ '^\(\d{2}\) \d{4,5}-\d{4}$') not valid;
alter table public.orders add constraint orders_recipient_phone_format check (recipient_phone is null or recipient_phone ~ '^\(\d{2}\) \d{4,5}-\d{4}$') not valid;

alter table public.customers add constraint customers_email_format
  check (email is null or (length(email) <= 254 and email ~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$')) not valid;
alter table public.customers add constraint customers_document_format
  check (document is null or document ~ '^(\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2})$') not valid;
alter table public.organizations add constraint organizations_document_format
  check (document is null or document ~ '^(\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2})$') not valid;
alter table public.customer_addresses add constraint customer_addresses_zip_format
  check (zip is null or zip ~ '^\d{5}-\d{3}$') not valid;

-- tamanhos máximos (evita textos gigantes enviados direto à API)
alter table public.customers add constraint customers_name_len check (char_length(name) between 1 and 200) not valid;
alter table public.customers add constraint customers_notes_len check (notes is null or char_length(notes) <= 4000) not valid;
alter table public.products add constraint products_name_len check (char_length(name) between 1 and 200) not valid;
alter table public.products add constraint products_description_len check (description is null or char_length(description) <= 4000) not valid;
alter table public.products add constraint products_price_range check (price >= 0 and price <= 1000000) not valid;
alter table public.orders add constraint orders_card_message_len check (card_message is null or char_length(card_message) <= 1000) not valid;
alter table public.orders add constraint orders_money_range check (delivery_fee >= 0 and discount >= 0 and delivery_fee <= 100000 and discount <= 1000000) not valid;
alter table public.supplies add constraint supplies_name_len check (char_length(name) between 1 and 200) not valid;
alter table public.supplies add constraint supplies_cost_range check (cost >= 0 and cost <= 1000000) not valid;

revoke execute on function public.format_br_phone(text) from public, anon;
