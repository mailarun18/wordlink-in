-- Remove the public SELECT policy that exposes user_id
-- Data is already accessed via secure RPC functions (resolve_public_word, get_recent_public_words)
DROP POLICY IF EXISTS "Public can view public word links" ON public.word_links;