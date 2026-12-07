begin;
create or replace function public.admin_catalog(page_in integer) returns setof public.products
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_perm(auth.uid(),'products') then raise exception 'صلاحية المنتجات مطلوبة'; end if;
 if page_in is null or page_in not between 0 and 1000000 then raise exception 'صفحة غير صالحة'; end if;
 return query select p.* from public.products p order by p.id limit 50 offset page_in*50;
end $$;
revoke all on function public.admin_catalog(int) from public,anon;
grant execute on function public.admin_catalog(int) to authenticated;
alter table public.products add constraint suntree_prices check(original_price>=0 and cost_price>=0 and min_stock>=0 and length(trim(sku))>0 and length(trim(name))>0) not valid;
commit;
