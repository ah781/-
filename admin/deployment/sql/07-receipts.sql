begin;
create or replace function public.admin_review_receipt(order_id_in uuid,approved boolean,reason_in text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not public.has_perm(auth.uid(),'receipts') then raise exception 'صلاحية السندات مطلوبة'; end if;
 if approved is null or (not approved and nullif(trim(reason_in),'') is null) then raise exception 'سبب الرفض مطلوب'; end if;
 update public.orders set receipt_status=case when approved then 'approved' else 'rejected' end,
 rejection_reason=case when approved then '' else trim(reason_in) end
 where id=order_id_in and receipt_status='pending' and receipt_path<>'' and status<>'cancelled';
 if not found then raise exception 'السند غير متاح للمراجعة'; end if;
 return true;
end $$;
revoke all on function public.admin_review_receipt(uuid,boolean,text) from public,anon;
grant execute on function public.admin_review_receipt(uuid,boolean,text) to authenticated;
-- Enforce private receipt delivery and resource-specific visibility of originals.
update storage.buckets set public=false where id='receipts';
alter table suntree_private.activity add column if not exists previous_receipt text,add column if not exists next_receipt text;
create or replace function suntree_private.log_change() returns trigger language plpgsql security definer set search_path='' as $$
declare prev jsonb; nxt jsonb;
begin
 if tg_op <> 'INSERT' then prev:=to_jsonb(old); end if;
 if tg_op <> 'DELETE' then nxt:=to_jsonb(new); end if;
 insert into suntree_private.activity(actor,entity,record_id,operation,previous_status,next_status,previous_receipt,next_receipt)
 values(auth.uid(),tg_table_name,coalesce(nxt->>'id',prev->>'id'),tg_op,prev->>'status',nxt->>'status',prev->>'receipt_status',nxt->>'receipt_status');
 return null;
end $$;
commit;
