CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 full_name text NOT NULL DEFAULT '', phone text NOT NULL DEFAULT '', city text NOT NULL DEFAULT '', address text NOT NULL DEFAULT '',
 lat double precision, lng double precision,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can read their own profile" ON public.profiles FOR SELECT TO authenticated USING ((SELECT auth.uid()) = id);
CREATE POLICY "Customers can create their own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = id);
CREATE POLICY "Customers can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = id) WITH CHECK ((SELECT auth.uid()) = id);
CREATE TABLE public.cart_items (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, product_id text NOT NULL, variant_label text NOT NULL DEFAULT '', quantity integer NOT NULL CHECK (quantity > 0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, product_id, variant_label)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT ALL ON public.cart_items TO service_role;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can read their own cart" ON public.cart_items FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Customers can add to their own cart" ON public.cart_items FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Customers can update their own cart" ON public.cart_items FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Customers can remove from their own cart" ON public.cart_items FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE TABLE public.favorites (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, product_id text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, product_id)
);
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can read their own favorites" ON public.favorites FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Customers can add their own favorites" ON public.favorites FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Customers can remove their own favorites" ON public.favorites FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE TABLE public.orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 order_number text NOT NULL, status text NOT NULL DEFAULT 'قيد التجهيز' CHECK (status IN ('قيد التجهيز', 'تم التوصيل')), items_count integer NOT NULL CHECK (items_count > 0), total numeric(12,2) NOT NULL CHECK (total >= 0),
 phone text NOT NULL DEFAULT '', delivery_label text NOT NULL DEFAULT '', delivery_address text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (user_id, order_number)
);
GRANT SELECT, INSERT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can read their own orders" ON public.orders FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Customers can create their own orders" ON public.orders FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE TABLE public.delivery_addresses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, name text NOT NULL, address text NOT NULL DEFAULT '', city text NOT NULL DEFAULT '', phone text NOT NULL DEFAULT '', lat double precision NOT NULL, lng double precision NOT NULL, is_default boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_addresses TO authenticated;
GRANT ALL ON public.delivery_addresses TO service_role;
ALTER TABLE public.delivery_addresses ENABLE ROW LEVEL SECURITY;
CREATE INDEX delivery_addresses_user_id_idx ON public.delivery_addresses(user_id);
CREATE POLICY "Users can view own delivery addresses" ON public.delivery_addresses FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own delivery addresses" ON public.delivery_addresses FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own delivery addresses" ON public.delivery_addresses FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own delivery addresses" ON public.delivery_addresses FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 INSERT INTO public.profiles(id, full_name, phone) VALUES (new.id, COALESCE(new.raw_user_meta_data ->> 'full_name',''), COALESCE(new.raw_user_meta_data ->> 'phone','')) ON CONFLICT(id) DO NOTHING;
 RETURN new;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();