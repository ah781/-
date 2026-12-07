begin;
create or replace function public.admin_dashboard(period_in text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare today_local date := (now() at time zone 'Asia/Aden')::date;
 start_day date; result jsonb;
begin
 if not public.has_perm(auth.uid(),'reports') then raise exception 'لا تملك صلاحية التقارير'; end if;
 start_day:= case period_in when 'today' then today_local when '7d' then today_local-6 when '30d' then today_local-29 when 'year' then date_trunc('year',today_local)::date end;
 if start_day is null then raise exception 'الفترة غير صالحة'; end if;
 with rows_in_period as (
 select status,total,(created_at at time zone 'Asia/Aden')::date as day from public.orders
 where created_at >= start_day::timestamp at time zone 'Asia/Aden' and created_at <= now()
 ), points as (
 select day,sum(total) as sales from rows_in_period where status='completed' group by day
 )
 select jsonb_build_object('sales',coalesce(sum(total) filter(where status='completed'),0),
 'orders',count(*),'points',coalesce((select jsonb_agg(jsonb_build_object('label',day,'sales',sales) order by day) from points),'[]'::jsonb))
 into result from rows_in_period;
 return result;
end $$;
revoke all on function public.admin_dashboard(text) from public,anon;
grant execute on function public.admin_dashboard(text) to authenticated;
create or replace function public.admin_accept_orders(enabled boolean) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not public.has_perm(auth.uid(),'settings') then raise exception 'صلاحية الإعدادات مطلوبة'; end if;
 update public.store_settings set accept_orders=enabled,updated_at=now() where id=1;
 if not found then raise exception 'سجل المتجر غير موجود'; end if;
 return enabled;
end $$;
revoke all on function public.admin_accept_orders(boolean) from public,anon;
grant execute on function public.admin_accept_orders(boolean) to authenticated;
commit;
