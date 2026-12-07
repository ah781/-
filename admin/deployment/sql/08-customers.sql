begin;
alter table public.profiles add column if not exists phone text not null default '',add column if not exists city text not null default '',add column if not exists address text not null default '',add column if not exists lat double precision,add column if not exists lng double precision,add column if not exists updated_at timestamptz not null default now();
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null,add column if not exists request_id uuid,add column if not exists currency text;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,full_name,email,phone) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),coalesce(new.email,''),coalesce(new.raw_user_meta_data->>'phone',''));
 return new;
end $$;
create unique index orders_customer_request on public.orders(user_id,request_id);
create table suntree_private.checkout_requests(user_id uuid references auth.users(id) on delete cascade,request_id uuid,payload jsonb not null,order_number bigint not null,primary key(user_id,request_id));
revoke all on suntree_private.checkout_requests from public,anon,authenticated;
create policy customer_own_orders on public.orders for select to authenticated using(user_id=auth.uid());
create policy customer_own_items on public.order_items for select to authenticated using(exists(select from public.orders where id=order_id and user_id=auth.uid()));
revoke execute on function public.place_order from anon,authenticated;

create or replace function public.customer_checkout(request_in uuid,details_in jsonb,items_in jsonb,receipt_in text)
returns bigint language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); cached suntree_private.checkout_requests%rowtype; num bigint; payload jsonb;
begin
 if uid is null or request_in is null then raise exception 'سجّل الدخول لإرسال الطلب';end if;
 payload:=jsonb_build_object('details',details_in,'items',items_in,'receipt',receipt_in);
 perform pg_advisory_xact_lock(hashtextextended(uid::text||request_in::text,0));
 select * into cached from suntree_private.checkout_requests where user_id=uid and request_id=request_in;
 if found then
 if cached.payload<>payload then raise exception 'تغيّرت بيانات محاولة إرسال الطلب';end if;
 return cached.order_number;
 end if;
 if receipt_in is null or receipt_in not like uid::text||'/%' or not exists(select from storage.objects where bucket_id='receipts' and name=receipt_in) then raise exception 'سند التحويل غير موجود';end if;
 if nullif(trim(details_in->>'name'),'') is null or nullif(trim(details_in->>'address'),'') is null or nullif(trim(details_in->>'reference'),'') is null or nullif(details_in->>'bank_id','') is null then raise exception 'أكمل بيانات الطلب والتحويل';end if;
 if not exists(select from public.bank_accounts b join public.store_settings s on s.id=1 where b.id=(details_in->>'bank_id')::uuid and b.visible and b.currency=s.currency and s.currency in ('YER','SAR','USD')) then raise exception 'حدد حساباً بعملة تسعير المتجر';end if;
 num:=public.place_order(details_in->>'name',details_in->>'phone',details_in->>'city',details_in->>'address',details_in->>'notes',(details_in->>'bank_id')::uuid,details_in->>'reference',items_in);
 update public.orders set user_id=uid,request_id=request_in,receipt_path=receipt_in,receipt_status='pending',currency=(select currency from public.store_settings where id=1) where order_number=num;
 insert into suntree_private.checkout_requests values(uid,request_in,payload,num);
 return num;
end $$;
revoke all on function public.customer_checkout(uuid,jsonb,jsonb,text) from public,anon;
grant execute on function public.customer_checkout(uuid,jsonb,jsonb,text) to authenticated;

create policy customer_receipt_upload on storage.objects for insert to authenticated with check(bucket_id='receipts' and split_part(name,'/',1)=auth.uid()::text and lower(name) ~ '\.(png|jpg|jpeg|webp)$');
create policy customer_receipt_read on storage.objects for select to authenticated using(bucket_id='receipts' and exists(select from public.orders where user_id=auth.uid() and receipt_path=name));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('receipts','receipts',false,5242880,array['image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
commit;
