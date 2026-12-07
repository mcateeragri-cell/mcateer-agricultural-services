BEGIN;
CREATE TABLE IF NOT EXISTS public.shop_business_profiles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 legal_name text NOT NULL, trading_name text NOT NULL DEFAULT '',
 company_number text NOT NULL DEFAULT '', registered_office text NOT NULL DEFAULT '',
 dispatch_address text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '',
 vat_status text NOT NULL DEFAULT 'pending' CHECK (vat_status IN ('pending','unregistered','registered')),
 vat_number text NOT NULL DEFAULT '', xi_number text NOT NULL DEFAULT '', eori text NOT NULL DEFAULT '',
 invoice_prefix text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT ''
);
ALTER TABLE public.shop_business_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shop_business_profiles FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.shop_business_profiles TO service_role;
ALTER TABLE public.shop_orders ADD COLUMN IF NOT EXISTS seller_snapshot jsonb;
COMMIT;
