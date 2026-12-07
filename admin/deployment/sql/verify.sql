-- Read-only post-deployment checks, as database owner. No business records are created.
do $$
begin
 if has_column_privilege('anon','public.products','cost_price','select')
 or has_column_privilege('authenticated','public.products','cost_price','select') then raise exception 'cost price is readable'; end if;
 if not has_column_privilege('anon','public.products','price','select') then raise exception 'public sale price unavailable'; end if;
 if has_column_privilege('authenticated','public.products','stock','update') then raise exception 'direct stock update enabled'; end if;
 if has_column_privilege('authenticated','public.orders','total','update') then raise exception 'direct order total update enabled'; end if;
 if has_function_privilege('anon','public.admin_catalog(integer)','execute') then raise exception 'public admin RPC grant'; end if;
 if has_schema_privilege('authenticated','suntree_private','usage') then raise exception 'private schema is exposed'; end if;
 if position('user_roles' in pg_get_functiondef('public.handle_new_user()'::regprocedure))>0 then raise exception 'signup still modifies roles'; end if;
 if exists(select from storage.buckets where id='receipts' and public) then raise exception 'public receipts bucket'; end if;
end $$;
