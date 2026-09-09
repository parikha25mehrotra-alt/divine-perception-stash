CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_settings TO anon, authenticated;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "app_settings open" ON public.app_settings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER app_settings_touch BEFORE UPDATE ON public.app_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
INSERT INTO public.app_settings (key, value) VALUES ('cost', '{
  "includeHardware": true,
  "includeThread": true,
  "threadPerPiece": 0.5,
  "threadMaterialId": 25,
  "includeGoldBag": true,
  "goldBagPerPiece": 1,
  "goldBagMaterialId": 38,
  "includeOuter": true,
  "outerPerOrder": 1,
  "outerMaterialId": 39,
  "includeLabel": true,
  "labelPerPiece": 1,
  "labelMaterialId": 37,
  "safetyBuffer": 5
}'::jsonb);