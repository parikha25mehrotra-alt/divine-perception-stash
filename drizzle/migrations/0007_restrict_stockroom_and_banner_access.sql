DROP POLICY IF EXISTS "materials open" ON public.materials;
CREATE POLICY "Signed-in users can manage materials" ON public.materials
  FOR ALL TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "stock_tasks open" ON public.stock_tasks;
CREATE POLICY "Signed-in users can manage stock tasks" ON public.stock_tasks
  FOR ALL TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "patterns open" ON public.patterns;
CREATE POLICY "Signed-in users can manage patterns" ON public.patterns
  FOR ALL TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "listings open" ON public.listings;
CREATE POLICY "Signed-in users can manage listings" ON public.listings
  FOR ALL TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "designs open" ON public.designs;
CREATE POLICY "Signed-in users can manage designs" ON public.designs
  FOR ALL TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "ready_made_inventory open" ON public.ready_made_inventory;
CREATE POLICY "Signed-in users can manage ready-made inventory" ON public.ready_made_inventory
  FOR ALL TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "orders open" ON public.orders;
CREATE POLICY "Signed-in users can manage orders" ON public.orders
  FOR ALL TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "channels open" ON public.channels;
CREATE POLICY "Signed-in users can manage channels" ON public.channels
  FOR ALL TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "app_settings open" ON public.app_settings;
CREATE POLICY "Signed-in users can manage app settings" ON public.app_settings
  FOR ALL TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can view banner images" ON storage.objects;
CREATE POLICY "Banner owners can view banner images" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'banner-images' AND owner_id = (select auth.uid()::text));

DROP POLICY IF EXISTS "Authenticated users can delete banner images" ON storage.objects;
CREATE POLICY "Banner owners can delete banner images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'banner-images' AND owner_id = (select auth.uid()::text));