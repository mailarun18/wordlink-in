-- Create function to check if word is used for current user and visibility
CREATE OR REPLACE FUNCTION public.is_word_used(p_word text, p_visibility text, p_user_id uuid DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT CASE 
    WHEN p_visibility = 'public' THEN
      -- For public words, check globally
      EXISTS (
        SELECT 1 FROM public.word_links
        WHERE word = p_word 
          AND visibility = 'public'::public.visibility
      )
    WHEN p_visibility = 'private' AND p_user_id IS NOT NULL THEN
      -- For private words, check for the specific user
      EXISTS (
        SELECT 1 FROM public.word_links
        WHERE word = p_word 
          AND visibility = 'private'::public.visibility
          AND user_id = p_user_id
      )
    ELSE
      false
  END
$function$;