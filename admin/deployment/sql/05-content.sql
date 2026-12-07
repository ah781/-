begin;
-- Prevent silent orphaning of products and child categories when deleting a category.
alter table public.products drop constraint if exists products_category_id_fkey,
 add constraint products_category_id_fkey foreign key(category_id) references public.categories(id) on delete restrict;
alter table public.categories drop constraint if exists categories_parent_id_fkey,
 add constraint categories_parent_id_fkey foreign key(parent_id) references public.categories(id) on delete restrict;
alter table public.orders drop constraint if exists orders_bank_account_id_fkey,
 add constraint orders_bank_account_id_fkey foreign key(bank_account_id) references public.bank_accounts(id) on delete restrict;
alter table public.banners add constraint suntree_banner_dates check(start_date is null or end_date is null or start_date<=end_date) not valid;
drop policy if exists "public active banners" on public.banners;
create policy "public active banners" on public.banners for select to anon,authenticated using
(public.has_perm(auth.uid(),'banners') or (active and (start_date is null or start_date<=(now() at time zone 'Asia/Aden')::date) and (end_date is null or end_date>=(now() at time zone 'Asia/Aden')::date)));
create or replace function public.admin_move_category(category_in uuid,direction_in int) returns boolean
language plpgsql security definer set search_path='' as $$
declare ids uuid[]; pos int; other_id uuid;
begin
 if not public.has_perm(auth.uid(),'categories') or direction_in is null or direction_in not in (-1,1) then raise exception 'العملية غير مسموحة'; end if;
 lock table public.categories in share row exclusive mode;
 select array_agg(id order by sort_order,id) into ids from public.categories;
 pos:=array_position(ids,category_in);
 if pos is null or ids[pos+direction_in] is null then raise exception 'تعذر تغيير الترتيب'; end if;
 other_id:=ids[pos+direction_in];ids[pos+direction_in]:=category_in;ids[pos]:=other_id;
 update public.categories c set sort_order=x.ord::int from unnest(ids) with ordinality x(id,ord) where x.id=c.id;
 return true;
end $$;
revoke all on function public.admin_move_category(uuid,int) from public,anon;
grant execute on function public.admin_move_category(uuid,int) to authenticated;
commit;
