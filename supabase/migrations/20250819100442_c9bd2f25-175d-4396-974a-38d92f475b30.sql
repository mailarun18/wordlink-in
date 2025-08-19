-- Allow anonymous users by making user_id nullable in word_links table
ALTER TABLE public.word_links ALTER COLUMN user_id DROP NOT NULL;

-- Update RLS policies to allow anonymous access for creating word links
DROP POLICY IF EXISTS "Users can create their own word links" ON public.word_links;
CREATE POLICY "Anyone can create word links" 
ON public.word_links 
FOR INSERT 
WITH CHECK (true);

-- Update policy to allow anonymous users to view public word links
DROP POLICY IF EXISTS "Public can resolve public word links" ON public.word_links;
CREATE POLICY "Anyone can resolve public word links" 
ON public.word_links 
FOR SELECT 
USING (visibility = 'public'::visibility);

-- Keep authenticated user policies for managing their own links
-- Users can only update/delete their own links (user_id must match auth.uid())