-- Public SELECT access to non-expired public word links
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'word_links'
      AND policyname = 'Public can view public word links'
  ) THEN
    CREATE POLICY "Public can view public word links"
    ON public.word_links
    FOR SELECT
    TO anon, authenticated
    USING (
      visibility = 'public'::public.visibility
      AND (expiry_date IS NULL OR expiry_date > now())
    );
  END IF;
END $$;