-- Drop the permissive INSERT policy
DROP POLICY IF EXISTS "Anyone can create word links" ON public.word_links;

-- Create new policy requiring authentication
CREATE POLICY "Authenticated users can create word links"
ON public.word_links
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL AND (user_id IS NULL OR user_id = auth.uid()));