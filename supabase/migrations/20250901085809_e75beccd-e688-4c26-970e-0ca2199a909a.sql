-- Remove public SELECT access to prevent exposing user_id in public records
-- This ensures only security-definer RPCs can expose curated columns

BEGIN;

-- Drop the public SELECT policy that allowed reading all columns (including user_id)
DROP POLICY IF EXISTS "Allow public access to public word links (safe columns only)" ON public.word_links;

COMMIT;