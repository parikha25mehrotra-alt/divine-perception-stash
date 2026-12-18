DROP POLICY IF EXISTS "sync_log insert" ON public.sync_log;
CREATE POLICY "Stockroom team can add sync log entries" ON public.sync_log
  FOR INSERT TO authenticated
  WITH CHECK ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "sync_log read" ON public.sync_log;
CREATE POLICY "Stockroom team can read sync log entries" ON public.sync_log
  FOR SELECT TO authenticated
  USING ((select lower(auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com'));

DROP POLICY IF EXISTS "Authenticated users can upload banner images" ON storage.objects;
CREATE POLICY "Stockroom team can upload owned banner images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'banner-images'
    AND owner_id = (select auth.uid()::text)
    AND lower((select auth.jwt() ->> 'email')) IN ('team@divineperception1111.app', 'editorjob@gmail.com')
  );