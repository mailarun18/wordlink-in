-- Drop the existing function and recreate it with expiry_date
DROP FUNCTION IF EXISTS public.get_recent_public_words(integer);

CREATE OR REPLACE FUNCTION public.get_recent_public_words(p_limit integer DEFAULT 10)
RETURNS TABLE(
    word text,
    url text,
    created_at timestamp with time zone,
    expiry_date timestamp with time zone,
    visibility text
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        wl.word,
        wl.url,
        wl.created_at,
        wl.expiry_date,
        wl.visibility::text
    FROM public.word_links wl
    WHERE wl.visibility = 'public'::public.visibility
      AND (wl.expiry_date IS NULL OR wl.expiry_date > NOW())
    ORDER BY wl.created_at DESC
    LIMIT COALESCE(p_limit, 10);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '';