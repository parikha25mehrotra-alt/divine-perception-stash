ALTER TABLE public.materials ADD COLUMN IF NOT EXISTS width_cm numeric;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'completed';
UPDATE public.materials SET category = 'closure_fabric' WHERE category = 'closure_band_fabric';
COMMENT ON COLUMN public.materials.width_cm IS 'Roll width in cm; stock added as length in metres converts to cm2 with this';
COMMENT ON COLUMN public.orders.status IS 'completed | partial (unfinished piece) | returned';