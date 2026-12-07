ALTER TABLE public.bank_accounts
  ADD COLUMN IF NOT EXISTS account_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS account_type text NOT NULL DEFAULT 'حساب جاري',
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'YER',
  ADD COLUMN IF NOT EXISTS logo text NOT NULL DEFAULT '';
GRANT SELECT ON public.bank_accounts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.bank_accounts TO authenticated;
GRANT ALL ON public.bank_accounts TO service_role;