ALTER TABLE public.shop_orders ADD COLUMN IF NOT EXISTS bridge_state text;
ALTER TABLE public.shop_orders ADD COLUMN IF NOT EXISTS invoice_id uuid;
