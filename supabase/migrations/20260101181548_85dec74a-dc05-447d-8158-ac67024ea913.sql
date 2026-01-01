-- Create a function to count public word links
CREATE OR REPLACE FUNCTION public.get_public_word_count()
RETURNS bigint
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT COUNT(*)
  FROM public.word_links
  WHERE visibility = 'public'::public.visibility
    AND (expiry_date IS NULL OR expiry_date > NOW())
$$;