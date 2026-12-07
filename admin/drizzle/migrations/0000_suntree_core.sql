create type public.app_role as enum ('admin','staff');

create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, full_name text not null default '', email text not null default '', created_at timestamptz not null default now());
grant select, update on public.profiles to authenticated; grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select, insert, delete on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create table public.staff_permissions (id uuid primary key default gen_random_uuid(), user_id uuid not null, permission text not null, unique(user_id, permission));
create index on public.staff_permissions(user_id);
grant select, insert, delete on public.staff_permissions to authenticated; grant all on public.staff_permissions to service_role;
alter table public.staff_permissions enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
create or replace function public.is_staff(_user_id uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.user_roles where user_id=_user_id) $$;
create or replace function public.has_perm(_user_id uuid, _perm text) returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(_user_id,'admin') or (public.has_role(_user_id,'staff') and exists (select 1 from public.staff_permissions where user_id=_user_id and permission=_perm)) $$;

create policy "own or admin profiles" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid());
create policy "read own or admin roles" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin manage roles" on public.user_roles for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin delete roles" on public.user_roles for delete to authenticated using (public.has_role(auth.uid(),'admin') and user_id <> auth.uid());
create policy "read own or admin perms" on public.staff_permissions for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin add perms" on public.staff_permissions for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin del perms" on public.staff_permissions for delete to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, email) values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.email,''));
  if not exists (select 1 from public.user_roles where role='admin') then
    insert into public.user_roles(user_id, role) values (new.id,'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.categories (id uuid primary key default gen_random_uuid(), name text not null, english_name text not null default '', parent_id uuid references public.categories(id) on delete set null, sort_order int not null default 1, image_url text not null default '', icon text not null default 'layers', visible boolean not null default true, featured boolean not null default false, description text not null default '', created_at timestamptz not null default now());
create index on public.categories(parent_id);

create table public.products (id uuid primary key default gen_random_uuid(), name text not null, sku text not null unique, category_id uuid references public.categories(id) on delete set null, subcategory text not null default '', brand text not null default 'SUNTREE', model text not null default '', price numeric(12,2) not null check (price >= 0), original_price numeric(12,2) not null default 0, cost_price numeric(12,2) not null default 0, stock int not null default 0 check (stock >= 0), min_stock int not null default 5, active boolean not null default true, images text[] not null default '{}', description text not null default '', specs jsonb not null default '[]', warranty text not null default '', warranty_details text not null default '', featured boolean not null default false, is_new boolean not null default false, special boolean not null default false, seo_title text not null default '', seo_description text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.products(category_id);

create table public.banners (id uuid primary key default gen_random_uuid(), title text not null, subtitle text not null default '', button_text text not null default '', link text not null default '', position text not null default 'الرئيسية', size text not null default 'كبير', sort_order int not null default 1, active boolean not null default true, home boolean not null default true, start_date date, end_date date, image_url text not null default '', style text not null default 'default', created_at timestamptz not null default now());

create table public.bank_accounts (id uuid primary key default gen_random_uuid(), bank_name text not null, beneficiary text not null, account_number text not null, iban text not null default '', visible boolean not null default true, sort_order int not null default 1, created_at timestamptz not null default now());

create table public.store_settings (id int primary key default 1 check (id = 1), store_name text not null default 'سنتري SUNTREE', logo_url text not null default '', phone text not null default '', whatsapp text not null default '', address text not null default '', email text not null default '', currency text not null default 'ريال', accept_orders boolean not null default true, low_stock_alerts boolean not null default true, updated_at timestamptz not null default now());
insert into public.store_settings(id) values (1);

create table public.orders (id uuid primary key default gen_random_uuid(), order_number bigint generated always as identity (start with 1001), customer_name text not null, phone text not null check (phone ~ '^7[0-9]{8}$'), city text not null default '', address text not null default '', notes text not null default '', status text not null default 'pending' check (status in ('pending','preparing','shipping','completed','cancelled')), total numeric(12,2) not null default 0, bank_account_id uuid references public.bank_accounts(id) on delete set null, transfer_reference text not null default '', receipt_path text not null default '', receipt_status text not null default 'none' check (receipt_status in ('none','pending','approved','rejected')), rejection_reason text not null default '', created_at timestamptz not null default now());
create index on public.orders(created_at); create index on public.orders(bank_account_id);

create table public.order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade, product_id uuid references public.products(id) on delete set null, name text not null, sku text not null default '', qty int not null check (qty > 0), unit_price numeric(12,2) not null, cost_price numeric(12,2) not null default 0, image text not null default '');
create index on public.order_items(order_id); create index on public.order_items(product_id);

create table public.stock_movements (id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade, type text not null check (type in ('in','out','adjust')), delta int not null, note text not null default '', created_by uuid, created_at timestamptz not null default now());
create index on public.stock_movements(product_id);

grant select on public.categories, public.products, public.banners, public.bank_accounts, public.store_settings to anon;
grant select, insert, update, delete on public.categories, public.products, public.banners, public.bank_accounts, public.orders, public.order_items to authenticated;
grant select, update on public.store_settings to authenticated;
grant select, insert on public.stock_movements to authenticated;
grant all on public.categories, public.products, public.banners, public.bank_accounts, public.store_settings, public.orders, public.order_items, public.stock_movements to service_role;

alter table public.categories enable row level security; alter table public.products enable row level security; alter table public.banners enable row level security; alter table public.bank_accounts enable row level security; alter table public.store_settings enable row level security; alter table public.orders enable row level security; alter table public.order_items enable row level security; alter table public.stock_movements enable row level security;

create policy "public visible categories" on public.categories for select to anon, authenticated using (visible or public.is_staff(auth.uid()));
create policy "staff write categories" on public.categories for all to authenticated using (public.has_perm(auth.uid(),'categories')) with check (public.has_perm(auth.uid(),'categories'));
create policy "public active products" on public.products for select to anon, authenticated using (active or public.is_staff(auth.uid()));
create policy "staff write products" on public.products for all to authenticated using (public.has_perm(auth.uid(),'products')) with check (public.has_perm(auth.uid(),'products'));
create policy "public active banners" on public.banners for select to anon, authenticated using (active or public.is_staff(auth.uid()));
create policy "staff write banners" on public.banners for all to authenticated using (public.has_perm(auth.uid(),'banners')) with check (public.has_perm(auth.uid(),'banners'));
create policy "public visible banks" on public.bank_accounts for select to anon, authenticated using (visible or public.is_staff(auth.uid()));
create policy "staff write banks" on public.bank_accounts for all to authenticated using (public.has_perm(auth.uid(),'banks')) with check (public.has_perm(auth.uid(),'banks'));
create policy "public settings" on public.store_settings for select to anon, authenticated using (true);
create policy "staff update settings" on public.store_settings for update to authenticated using (public.has_perm(auth.uid(),'settings'));
create policy "staff read orders" on public.orders for select to authenticated using (public.has_perm(auth.uid(),'orders') or public.has_perm(auth.uid(),'receipts') or public.has_perm(auth.uid(),'reports'));
create policy "staff update orders" on public.orders for update to authenticated using (public.has_perm(auth.uid(),'orders') or public.has_perm(auth.uid(),'receipts'));
create policy "staff insert orders" on public.orders for insert to authenticated with check (public.has_perm(auth.uid(),'orders'));
create policy "staff delete orders" on public.orders for delete to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "staff read items" on public.order_items for select to authenticated using (public.has_perm(auth.uid(),'orders') or public.has_perm(auth.uid(),'receipts') or public.has_perm(auth.uid(),'reports'));
create policy "staff write items" on public.order_items for all to authenticated using (public.has_perm(auth.uid(),'orders')) with check (public.has_perm(auth.uid(),'orders'));
create policy "staff read movements" on public.stock_movements for select to authenticated using (public.has_perm(auth.uid(),'inventory'));
create policy "staff add movements" on public.stock_movements for insert to authenticated with check (public.has_perm(auth.uid(),'inventory') and created_by = auth.uid());

create or replace function public.apply_stock_movement() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.type = 'adjust' then
    update public.products set stock = greatest(new.delta,0), updated_at = now() where id = new.product_id;
  else
    update public.products set stock = greatest(stock + new.delta,0), updated_at = now() where id = new.product_id;
  end if;
  return new;
end $$;
create trigger stock_movement_apply after insert on public.stock_movements for each row execute function public.apply_stock_movement();

create or replace function public.place_order(_customer_name text, _phone text, _city text, _address text, _notes text, _bank_account_id uuid, _transfer_reference text, _items jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare _order_id uuid; _num bigint; _total numeric := 0; _it jsonb; _p public.products%rowtype; _q int;
begin
  if _phone !~ '^7[0-9]{8}$' then raise exception 'رقم الهاتف يجب أن يبدأ بالرقم 7 ويتكون من 9 أرقام'; end if;
  if coalesce(trim(_customer_name),'') = '' then raise exception 'اسم العميل مطلوب'; end if;
  if jsonb_array_length(_items) = 0 then raise exception 'الطلب فارغ'; end if;
  insert into public.orders(customer_name, phone, city, address, notes, bank_account_id, transfer_reference) values (_customer_name, _phone, coalesce(_city,''), coalesce(_address,''), coalesce(_notes,''), _bank_account_id, coalesce(_transfer_reference,'')) returning id, order_number into _order_id, _num;
  for _it in select * from jsonb_array_elements(_items) loop
    _q := (_it->>'qty')::int;
    select * into _p from public.products where id = (_it->>'product_id')::uuid and active;
    if not found or _q <= 0 then raise exception 'منتج غير متاح'; end if;
    if _p.stock < _q then raise exception 'الكمية غير متوفرة: %', _p.name; end if;
    insert into public.order_items(order_id, product_id, name, sku, qty, unit_price, cost_price, image) values (_order_id, _p.id, _p.name, _p.sku, _q, _p.price, _p.cost_price, coalesce(_p.images[1],''));
    update public.products set stock = stock - _q where id = _p.id;
    _total := _total + _p.price * _q;
  end loop;
  update public.orders set total = _total where id = _order_id;
  return _num;
end $$;
revoke all on function public.place_order from public;
grant execute on function public.place_order to anon, authenticated;

create policy "media read" on storage.objects for select to anon, authenticated using (bucket_id = 'media');
create policy "media staff write" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_staff(auth.uid()));
create policy "media staff delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_staff(auth.uid()));
create policy "receipts staff read" on storage.objects for select to authenticated using (bucket_id = 'receipts' and (public.has_perm(auth.uid(),'receipts') or public.has_perm(auth.uid(),'orders')));
create policy "receipts staff write" on storage.objects for insert to authenticated with check (bucket_id = 'receipts' and public.has_perm(auth.uid(),'orders'));