-- Fix search_path for validate_word_links_visibility function
CREATE OR REPLACE FUNCTION public.validate_word_links_visibility()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NEW.visibility = 'private'::public.visibility AND NEW.user_id IS NULL THEN
    RAISE EXCEPTION 'Private word links require user_id';
  END IF;
  RETURN NEW;
END;
$function$;