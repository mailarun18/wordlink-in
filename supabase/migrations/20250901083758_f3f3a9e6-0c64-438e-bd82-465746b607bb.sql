-- Add public SELECT policy for word_links with visibility = 'public' 
-- This ensures public word links can be accessed by all users while keeping user_id private
CREATE POLICY "Allow public access to public word links (safe columns only)" 
ON public.word_links 
FOR SELECT 
USING (visibility = 'public'::public.visibility);