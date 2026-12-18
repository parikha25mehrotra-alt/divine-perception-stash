DROP POLICY IF EXISTS "Signed-in users can manage materials" ON public.materials;
CREATE POLICY "Stockroom team can manage materials" ON public.materials
  FOR ALL TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'))
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "Signed-in users can manage stock tasks" ON public.stock_tasks;
CREATE POLICY "Stockroom team can manage stock tasks" ON public.stock_tasks
  FOR ALL TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'))
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "Signed-in users can manage patterns" ON public.patterns;
CREATE POLICY "Stockroom team can manage patterns" ON public.patterns
  FOR ALL TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'))
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "Signed-in users can manage listings" ON public.listings;
CREATE POLICY "Stockroom team can manage listings" ON public.listings
  FOR ALL TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'))
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "Signed-in users can manage designs" ON public.designs;
CREATE POLICY "Stockroom team can manage designs" ON public.designs
  FOR ALL TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'))
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "Signed-in users can manage ready-made inventory" ON public.ready_made_inventory;
CREATE POLICY "Stockroom team can manage ready-made inventory" ON public.ready_made_inventory
  FOR ALL TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'))
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "Signed-in users can manage orders" ON public.orders;
CREATE POLICY "Stockroom team can manage orders" ON public.orders
  FOR ALL TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'))
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "Signed-in users can manage channels" ON public.channels;
CREATE POLICY "Stockroom team can manage channels" ON public.channels
  FOR ALL TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'))
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "Signed-in users can manage app settings" ON public.app_settings;
CREATE POLICY "Stockroom team can manage app settings" ON public.app_settings
  FOR ALL TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'))
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));