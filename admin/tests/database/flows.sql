-- Run after all baseline and deployment SQL, on the disposable fixture database only.
insert into auth.users values('10000000-0000-4000-8000-000000000001','admin@local.test',now(),'{}');
do $$begin
 if exists(select from public.user_roles) then raise exception 'registration assigned an admin'; end if;
end $$;
insert into public.user_roles(user_id,role) values('10000000-0000-4000-8000-000000000001','admin');
insert into public.products(id,name,sku,price,cost_price,stock) values('20000000-0000-4000-8000-000000000001','اختبار','QA-1',125,70,3);
set role anon;
select public.place_order('عميل','712345678','','','',null,'','[{"product_id":"20000000-0000-4000-8000-000000000001","qty":1},{"product_id":"20000000-0000-4000-8000-000000000001","qty":1}]');
reset role;
do $$begin
 if (select stock from public.products where sku='QA-1')<>1 or (select total from public.orders)<>250 or (select count(*) from public.order_items)<>1 then raise exception 'incorrect order totals or inventory'; end if;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
select public.admin_order_status((select id from public.orders),'cancelled');
select public.admin_order_status((select id from public.orders),'cancelled');
select public.admin_catalog(0);
select public.admin_inventory(0);
select public.admin_dashboard('7d');
select public.admin_accept_orders(false);
reset role;
do $$begin
 if (select stock from public.products where sku='QA-1')<>3 or (select count(*) from public.stock_movements)<>2 then raise exception 'repeat cancellation did not restore exactly once'; end if;
 if not exists(select from suntree_private.activity where previous_status='pending' and next_status='cancelled' and actor is not null) then raise exception 'missing audit event';end if;
end $$;
-- Receipt approval must be traceable. Re-reviewing a finalized receipt must not overwrite its decision.
insert into public.orders(customer_name,phone,receipt_path,receipt_status) values('اختبار سند','711111111','fixture/receipt','pending');
set role authenticated;
select public.admin_review_receipt((select id from public.orders where receipt_path='fixture/receipt'),false,'صورة غير مقروءة');
reset role;
do $$begin
 if not exists(select from public.orders where receipt_path='fixture/receipt' and receipt_status='rejected' and rejection_reason='صورة غير مقروءة') then raise exception 'receipt decision not saved';end if;
 if not exists(select from suntree_private.activity where next_receipt='rejected' and previous_receipt='pending') then raise exception 'receipt audit missing';end if;
end $$;
