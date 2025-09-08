-- Adjust uniqueness to avoid cross-user conflicts for private words
-- 1) Drop global unique constraint on word
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE c.conname = 'word_links_word_unique'
      AND n.nspname = 'public'
      AND t.relname = 'word_links'
  ) THEN
    ALTER TABLE public.word_links DROP CONSTRAINT word_links_word_unique;
  END IF;
END $$;

-- 2) Create partial unique index for public words (globally unique)
CREATE UNIQUE INDEX IF NOT EXISTS word_links_unique_public_word
ON public.word_links (word)
WHERE visibility = 'public'::public.visibility;

-- 3) Create partial unique index for private words (unique per user)
CREATE UNIQUE INDEX IF NOT EXISTS word_links_unique_private_user_word
ON public.word_links (user_id, word)
WHERE visibility = 'private'::public.visibility AND user_id IS NOT NULL;