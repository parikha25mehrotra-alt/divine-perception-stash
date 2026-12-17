CREATE POLICY "Authenticated users can view banner images"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'banner-images');

CREATE POLICY "Authenticated users can upload banner images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'banner-images');

CREATE POLICY "Authenticated users can delete banner images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'banner-images');