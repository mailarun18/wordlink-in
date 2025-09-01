-- Fix exposure of user_id by removing public SELECT and adding safe RPCs

-- 1) Remove public SELECT policy on base table
DROP POLICY IF EXISTS "Anyone can resolve public word links" ON public.word_links;

-- 2) Secure resolver for a single public word (no user_id exposed)
CREATE OR REPLACE FUNCTION public.resolve_public_word(p_word text)
RETURNS TABLE (
  url text,
  expiry_date timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT wl.url, wl.expiry_date
  FROM public.word_links AS wl
  WHERE wl.visibility = 'public'::public.visibility
    AND wl.word = p_word
  ORDER BY wl.created_at DESC
  LIMIT 1
$$;
GRANT EXECUTE ON FUNCTION public.resolve_public_word(text) TO anon, authenticated;

-- 3) Recent public words (no user_id)
CREATE OR REPLACE FUNCTION public.get_recent_public_words(p_limit integer DEFAULT 10)
RETURNS TABLE (
  word text,
  url text,
  created_at timestamptz,
  visibility public.visibility
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT wl.word, wl.url, wl.created_at, wl.visibility
  FROM public.word_links AS wl
  WHERE wl.visibility = 'public'::public.visibility
  ORDER BY wl.created_at DESC
  LIMIT COALESCE(p_limit, 10)
$$;
GRANT EXECUTE ON FUNCTION public.get_recent_public_words(integer) TO anon, authenticated;

-- 4) Find existing public word by URL (no user_id)
CREATE OR REPLACE FUNCTION public.find_public_word_by_url(p_url text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT wl.word
  FROM public.word_links AS wl
  WHERE wl.visibility = 'public'::public.visibility
    AND wl.url = p_url
  ORDER BY wl.created_at DESC
  LIMIT 1
$$;
GRANT EXECUTE ON FUNCTION public.find_public_word_by_url(text) TO anon, authenticated;

-- 5) Check if a public word is already used (no user_id)
CREATE OR REPLACE FUNCTION public.is_public_word_used(p_word text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.word_links AS wl
    WHERE wl.visibility = 'public'::public.visibility
      AND wl.word = p_word
  )
$$;
GRANT EXECUTE ON FUNCTION public.is_public_word_used(text) TO anon, authenticated;