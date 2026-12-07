begin;
create or replace function public.admin_inventory(page_in integer) returns table(id uuid,name text,sku text,stock int,min_stock int)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_perm(auth.uid(),'inventory') then raise exception 'صلاحية المخزون مطلوبة'; end if;
 if page_in is null or page_in not between 0 and 1000000 then raise exception 'صفحة غير صالحة'; end if;
 return query select p.id,p.name,p.sku,p.stock,p.min_stock from public.products p order by p.name,p.id limit 25 offset page_in*25;
end $$;
revoke all on function public.admin_inventory(int) from public,anon;
grant execute on function public.admin_inventory(int) to authenticated;
commit;
