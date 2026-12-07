begin;
create or replace function public.admin_employees() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_role(auth.uid(),'admin') then raise exception 'صلاحية المالك مطلوبة';end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.full_name,'email',p.email,'role',r.role,'permissions',(select coalesce(jsonb_agg(permission),'[]'::jsonb) from public.staff_permissions where user_id=p.id)) order by p.created_at),'[]'::jsonb) from public.profiles p join public.user_roles r on r.user_id=p.id);
end $$;
create or replace function public.admin_set_staff(email_in text,permissions_in text[],enabled boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if not public.has_role(auth.uid(),'admin') then raise exception 'صلاحية المالك مطلوبة';end if;
 if enabled is null or permissions_in is null or exists(select from unnest(permissions_in) x where x not in ('products','categories','banners','orders','receipts','inventory','banks','reports','settings')) then raise exception 'صلاحيات غير صالحة';end if;
 select id into target from auth.users where lower(email)=lower(trim(email_in)) and email_confirmed_at is not null;
 if target is null or target=auth.uid() or public.has_role(target,'admin') or exists(select from public.user_roles where user_id=target and role='admin') then raise exception 'اختر حساب موظف مؤكد البريد';end if;
 perform pg_advisory_xact_lock(hashtextextended(target::text,0));
 delete from public.staff_permissions where user_id=target;
 delete from public.user_roles where user_id=target and role='staff';
 if enabled then
 insert into public.user_roles(user_id,role) values(target,'staff');
 insert into public.staff_permissions(user_id,permission) select target,x from (select distinct unnest(permissions_in) x) permissions;
 end if;
 return true;
end $$;
revoke all on function public.admin_employees(),public.admin_set_staff(text,text[],boolean) from public,anon;
grant execute on function public.admin_employees(),public.admin_set_staff(text,text[],boolean) to authenticated;
commit;
