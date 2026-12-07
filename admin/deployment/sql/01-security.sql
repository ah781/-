-- Apply to a staging copy after the two managed baseline migrations.
begin;
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,full_name,email)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),coalesce(new.email,''));
  return new;
end $$;

-- Helpers used by RLS only answer questions about the caller.
create or replace function public.has_role(_user_id uuid,_role public.app_role) returns boolean
language sql stable security definer set search_path='' as $$
 select _user_id is not distinct from auth.uid() and exists(select from public.user_roles where user_id=_user_id and role=_role)
$$;
create or replace function public.is_staff(_user_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select _user_id is not distinct from auth.uid() and exists(select from public.user_roles where user_id=_user_id)
$$;
-- Explicit storefront columns. Clients must use these columns rather than SELECT *.
revoke select on public.products from public,anon,authenticated;
grant select(id,name,sku,category_id,subcategory,brand,model,price,original_price,stock,
active,images,description,specs,warranty,warranty_details,featured,is_new,special,
seo_title,seo_description,created_at,updated_at) on public.products to anon,authenticated;
drop policy if exists "public active products" on public.products;
create policy "public active products" on public.products for select to anon,authenticated
using(active or public.has_perm(auth.uid(),'products') or public.has_perm(auth.uid(),'inventory'));
drop policy if exists "public visible banks" on public.bank_accounts;
create policy "public visible banks" on public.bank_accounts for select to anon,authenticated
using(visible or public.has_perm(auth.uid(),'banks'));

create schema if not exists suntree_private;
revoke all on schema suntree_private from public,anon,authenticated;
create table if not exists suntree_private.activity (
 id bigint generated always as identity primary key, occurred_at timestamptz not null default now(),
 actor uuid, entity text not null, record_id text not null, operation text not null,
 previous_status text, next_status text
);
revoke all on suntree_private.activity from public,anon,authenticated;
create or replace function suntree_private.log_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare prev jsonb; nxt jsonb;
begin
 if tg_op <> 'INSERT' then prev:=to_jsonb(old); end if;
 if tg_op <> 'DELETE' then nxt:=to_jsonb(new); end if;
 insert into suntree_private.activity(actor,entity,record_id,operation,previous_status,next_status)
 values(auth.uid(),tg_table_name,coalesce(nxt->>'id',prev->>'id'),tg_op,prev->>'status',nxt->>'status');
 return null;
end $$;
do $$ declare t text; begin
 foreach t in array array['orders','bank_accounts','user_roles','staff_permissions','products','stock_movements','store_settings'] loop
 execute format('drop trigger if exists suntree_audit on public.%I',t);
 execute format('create trigger suntree_audit after insert or update or delete on public.%I for each row execute function suntree_private.log_change()',t);
 end loop;
end $$;

drop policy if exists "staff read orders" on public.orders;
create policy "staff read orders" on public.orders for select to authenticated using(public.has_perm(auth.uid(),'orders') or public.has_perm(auth.uid(),'receipts'));
drop policy if exists "staff read items" on public.order_items;
create policy "staff read items" on public.order_items for select to authenticated using(public.has_perm(auth.uid(),'orders') or public.has_perm(auth.uid(),'receipts'));
revoke select on public.order_items from public,anon,authenticated;
grant select(id,order_id,product_id,name,sku,qty,unit_price,image) on public.order_items to authenticated;

-- The original policies on order writes allowed receipt reviewers to edit totals.
revoke insert,update,delete on public.orders, public.order_items from public,anon,authenticated;
revoke update,insert on public.products from public,anon,authenticated;
grant update(name,sku,category_id,subcategory,brand,model,price,original_price,cost_price,min_stock,active,images,description,specs,warranty,warranty_details,featured,is_new,special,seo_title,seo_description) on public.products to authenticated;
grant insert(name,sku,category_id,subcategory,brand,model,price,original_price,cost_price,min_stock,active,images,description,specs,warranty,warranty_details,featured,is_new,special,seo_title,seo_description) on public.products to authenticated;
revoke delete on public.products from public,anon,authenticated;

create or replace function public.apply_stock_movement() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if (new.type='in' and new.delta<=0) or (new.type='out' and new.delta>=0) or (new.type='adjust' and new.delta<0) then
 raise exception 'كمية غير صالحة'; end if;
 update public.products set stock=case when new.type='adjust' then new.delta else stock+new.delta end,
 updated_at=now() where id=new.product_id;
 -- products.stock CHECK rejects insufficient stock, rolling back the movement.
 return new;
end $$;

-- Require a resource-specific permission for shared media.
drop policy if exists "media staff write" on storage.objects;
drop policy if exists "media staff delete" on storage.objects;
create policy "media staff write" on storage.objects for insert to authenticated
with check(bucket_id='media' and split_part(name,'/',1) in ('products','categories','banners','banks')
and public.has_perm(auth.uid(),split_part(name,'/',1)));
create policy "media staff delete" on storage.objects for delete to authenticated
using(bucket_id='media' and split_part(name,'/',1) in ('products','categories','banners','banks')
and public.has_perm(auth.uid(),split_part(name,'/',1)));

commit;
