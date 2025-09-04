-- Update the get_recent_public_words function to include expiry_date
CREATE OR REPLACE FUNCTION get_recent_public_words(p_limit INTEGER DEFAULT 10)
RETURNS TABLE(
    word TEXT,
    url TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    expiry_date TIMESTAMP WITH TIME ZONE,
    visibility TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        wl.word,
        wl.url,
        wl.created_at,
        wl.expiry_date,
        wl.visibility::TEXT
    FROM word_links wl
    WHERE wl.visibility = 'public'
      AND (wl.expiry_date IS NULL OR wl.expiry_date > NOW())
    ORDER BY wl.created_at DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;