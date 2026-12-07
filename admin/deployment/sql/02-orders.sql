begin;
create or replace function public.place_order(_customer_name text,_phone text,_city text,_address text,_notes text,_bank_account_id uuid,_transfer_reference text,_items jsonb)
returns bigint language plpgsql security definer set search_path='' as $$
declare oid uuid; num bigint; itm record; prod public.products%rowtype; total_due numeric:=0;
begin
 if not coalesce((select accept_orders from public.store_settings where id=1 for share),false) then raise exception 'استقبال الطلبات متوقف'; end if;
 if coalesce(_phone,'') !~ '^7[0-9]{8}$' or nullif(trim(_customer_name),'') is null then raise exception 'تحقق من الاسم ورقم الهاتف'; end if;
 if jsonb_typeof(_items) is distinct from 'array' then raise exception 'قائمة المنتجات مطلوبة'; end if;
 if jsonb_array_length(_items) not between 1 and 100 then raise exception 'عدد بنود غير صالح'; end if;
 if exists(select from jsonb_array_elements(_items) v where coalesce(v->>'qty','') !~ '^[1-9][0-9]{0,5}$' or v->>'product_id' is null) then raise exception 'كمية أو منتج غير صالح'; end if;
 if _bank_account_id is not null and not exists(select from public.bank_accounts where id=_bank_account_id and visible for share) then raise exception 'الحساب البنكي غير متاح'; end if;
 insert into public.orders(customer_name,phone,city,address,notes,bank_account_id,transfer_reference)
 values(trim(_customer_name),_phone,coalesce(_city,''),coalesce(_address,''),coalesce(_notes,''),_bank_account_id,coalesce(_transfer_reference,'')) returning id,order_number into oid,num;
 for itm in select (v->>'product_id')::uuid pid,sum((v->>'qty')::int)::int qty from jsonb_array_elements(_items) v group by 1 order by 1 loop
 select * into prod from public.products where id=itm.pid and active for update;
 if not found or prod.stock<itm.qty then raise exception 'المنتج أو الكمية غير متاحة'; end if;
 insert into public.order_items(order_id,product_id,name,sku,qty,unit_price,cost_price,image) values(oid,prod.id,prod.name,prod.sku,itm.qty,prod.price,prod.cost_price,coalesce(prod.images[1],''));
 insert into public.stock_movements(product_id,type,delta,note,created_by) values(prod.id,'out',-itm.qty,'طلب '||num,auth.uid());
 total_due:=total_due+prod.price*itm.qty;
 end loop;
 update public.orders set total=total_due where id=oid;
 return num;
end $$;

create or replace function public.admin_order_status(order_id_in uuid,status_in text) returns void
language plpgsql security definer set search_path='' as $$
declare o public.orders%rowtype; item record;
begin
 if not public.has_perm(auth.uid(),'orders') then raise exception 'لا تملك صلاحية الطلبات'; end if;
 select * into strict o from public.orders where id=order_id_in for update;
 if o.status=status_in then return; end if;
 if not ((o.status='pending' and status_in in ('preparing','cancelled')) or (o.status='preparing' and status_in in ('shipping','cancelled')) or (o.status='shipping' and status_in='completed')) then raise exception 'تغيير الحالة غير مسموح'; end if;
 if status_in='cancelled' then
 for item in select product_id,sum(qty)::int qty from public.order_items where order_id=o.id group by 1 order by 1 loop
 if item.product_id is null then raise exception 'تعذر تحديد منتج لإعادة المخزون'; end if;
 insert into public.stock_movements(product_id,type,delta,note,created_by) values(item.product_id,'in',item.qty,'إلغاء الطلب '||o.order_number,auth.uid());
 end loop; end if;
 update public.orders set status=status_in where id=o.id;
end $$;
revoke all on function public.admin_order_status(uuid,text) from public,anon;
grant execute on function public.admin_order_status(uuid,text) to authenticated;
commit;
