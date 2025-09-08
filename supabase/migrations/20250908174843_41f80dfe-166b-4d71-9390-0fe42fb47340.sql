-- Fix duplicate key errors by adjusting uniqueness to scope by visibility/user
-- 1) Drop legacy unique constraint/index enforcing global uniqueness on word
ALTER TABLE public.word_links DROP CONSTRAINT IF EXISTS word_links_word_unique;
DROP INDEX IF EXISTS public.word_links_word_unique;
DROP INDEX IF EXISTS public.word_links_word_key;

-- 2) Enforce uniqueness rules correctly
-- Public words must be globally unique
CREATE UNIQUE INDEX IF NOT EXISTS word_links_unique_public_word
ON public.word_links (word)
WHERE visibility = 'public'::public.visibility;

-- Private words must be unique per user
CREATE UNIQUE INDEX IF NOT EXISTS word_links_unique_private_user_word
ON public.word_links (user_id, word)
WHERE visibility = 'private'::public.visibility;

-- 3) Validation trigger: ensure private links have a user_id
CREATE OR REPLACE FUNCTION public.validate_word_links_visibility()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.visibility = 'private'::public.visibility AND NEW.user_id IS NULL THEN
    RAISE EXCEPTION 'Private word links require user_id';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_word_links_visibility ON public.word_links;
CREATE TRIGGER trg_validate_word_links_visibility
BEFORE INSERT OR UPDATE ON public.word_links
FOR EACH ROW EXECUTE FUNCTION public.validate_word_links_visibility();