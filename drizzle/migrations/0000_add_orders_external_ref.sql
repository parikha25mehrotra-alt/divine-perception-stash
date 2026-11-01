ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS external_ref TEXT;
CREATE INDEX IF NOT EXISTS orders_external_ref_idx ON public.orders (external_ref) WHERE external_ref IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;