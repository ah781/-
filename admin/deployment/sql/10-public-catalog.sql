begin;
create or replace function public.store_catalog() returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object(
'products',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',name,'price',price,'category',coalesce(c.english_name,''),'image',coalesce(images[1],''),'inStock',stock>0,'stock',stock,'section',case when is_new then 'new' else 'featured' end,'badge',case when featured then 'مميز' else '' end,'description',description,'warranty',warranty,'actionType','circle-cart','currencyLabel',(select currency from public.store_settings where id=1))) from public.products p left join public.categories c on p.category_id = c.id where p.active),'[]'::jsonb),
'categories',coalesce((select jsonb_agg(jsonb_build_object('id',english_name,'label',name,'image',image_url,'parentId',coalesce((select english_name from public.categories where id = categories.parent_id),''),'sortOrder',sort_order,'imageScale',coalesce(image_scale,0.8),'imageX',coalesce(image_x,50),'imageY',coalesce(image_y,50),'banner','') order by sort_order,id) from public.categories where visible),'[]'::jsonb),
'banners',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title,'ribbon',subtitle,'image',image_url,'features',jsonb_build_array('','','')) order by sort_order,id) from public.banners where active and home and (start_date is null or start_date<=(now() at time zone 'Asia/Aden')::date) and (end_date is null or end_date>=(now() at time zone 'Asia/Aden')::date)),'[]'::jsonb),
'banks',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',bank_name,'holder',beneficiary,'number',account_number,'currency',currency,'logo',logo) order by sort_order,id) from public.bank_accounts where visible),'[]'::jsonb),
'currency',(select currency from public.store_settings where id=1),
'acceptOrders',coalesce((select accept_orders from public.store_settings where id=1),false));
$$;
revoke all on function public.store_catalog() from public;
grant execute on function public.store_catalog() to anon,authenticated;
commit;

create or replace function public.customer_orders() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(jsonb_build_object('id',o.order_number::text,'date',to_char(o.created_at at time zone 'Asia/Aden','YYYY-MM-DD'),'status',case o.status when 'completed' then 'تم التوصيل' when 'shipping' then 'جاري الشحن' when 'cancelled' then 'ملغي' when 'pending' then 'بانتظار التأكيد' else 'قيد التجهيز' end,'currency',o.currency,'total',o.total,'phone',o.phone,'recipient',o.customer_name,'city',o.city,'deliveryAddress',o.address,'note',o.notes,'itemsCount',(select coalesce(sum(qty),0) from public.order_items where order_id=o.id),'lines',(select jsonb_agg(jsonb_build_object('title',name,'model',sku,'quantity',qty,'unitPrice',unit_price,'image',image)) from public.order_items where order_id=o.id)) order by o.created_at desc),'[]'::jsonb)
from public.orders o where o.user_id=auth.uid();
$$;
revoke all on function public.customer_orders() from public,anon;
grant execute on function public.customer_orders() to authenticated;
