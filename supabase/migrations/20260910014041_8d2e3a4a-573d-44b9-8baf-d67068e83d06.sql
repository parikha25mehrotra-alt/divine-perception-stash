CREATE TABLE public.channels (
  id text PRIMARY KEY,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'marketplace',
  active boolean NOT NULL DEFAULT false,
  api_mode text NOT NULL DEFAULT 'manual',
  display_cap integer NOT NULL DEFAULT 5,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.channels TO anon, authenticated;
GRANT ALL ON public.channels TO service_role;
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "channels open" ON public.channels FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER channels_touch BEFORE UPDATE ON public.channels FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id text NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  design_id bigint REFERENCES public.designs(id) ON DELETE CASCADE,
  design_name text NOT NULL DEFAULT '',
  product_type text NOT NULL,
  size text NOT NULL,
  sku text NOT NULL DEFAULT '',
  listed_qty integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (channel_id, design_id, product_type, size)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listings TO anon, authenticated;
GRANT ALL ON public.listings TO service_role;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "listings open" ON public.listings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER listings_touch BEFORE UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX listings_channel_idx ON public.listings (channel_id);

CREATE TABLE public.stock_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id text NOT NULL,
  listing_id uuid REFERENCES public.listings(id) ON DELETE CASCADE,
  sku text NOT NULL DEFAULT '',
  design_name text NOT NULL DEFAULT '',
  product_type text NOT NULL DEFAULT '',
  size text NOT NULL DEFAULT '',
  from_qty integer NOT NULL DEFAULT 0,
  to_qty integer NOT NULL DEFAULT 0,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  done_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stock_tasks TO anon, authenticated;
GRANT ALL ON public.stock_tasks TO service_role;
ALTER TABLE public.stock_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stock_tasks open" ON public.stock_tasks FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE INDEX stock_tasks_status_idx ON public.stock_tasks (status, created_at DESC);

INSERT INTO public.channels (id, name, kind, active, api_mode, display_cap, notes) VALUES
  ('flipkart', 'Flipkart', 'marketplace', true, 'manual', 5, 'API not working yet — update quantities by hand in Seller Hub.'),
  ('amazon_in', 'Amazon India', 'marketplace', false, 'manual', 5, 'Turn on when you start selling here.'),
  ('myntra', 'Myntra', 'marketplace', false, 'manual', 5, 'Turn on when you start selling here.');