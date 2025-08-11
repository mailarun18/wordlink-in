-- Enums
CREATE TYPE public.visibility AS ENUM ('public', 'private');
CREATE TYPE public.language_code AS ENUM ('en', 'es', 'fr', 'de');

-- Timestamp update function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Core table: word_links
CREATE TABLE public.word_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  word TEXT NOT NULL,
  url TEXT NOT NULL,
  visibility public.visibility NOT NULL DEFAULT 'public',
  language public.language_code NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Constraints and indexes
CREATE UNIQUE INDEX word_links_word_unique ON public.word_links (lower(word));
CREATE UNIQUE INDEX word_links_user_url_unique ON public.word_links (user_id, url);
CREATE INDEX word_links_user_id_idx ON public.word_links (user_id);

-- Enable RLS
ALTER TABLE public.word_links ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public can resolve public word links"
ON public.word_links
FOR SELECT
USING (visibility = 'public');

CREATE POLICY "Users can view their own word links"
ON public.word_links
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own word links"
ON public.word_links
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own word links"
ON public.word_links
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own word links"
ON public.word_links
FOR DELETE
USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER set_word_links_updated_at
BEFORE UPDATE ON public.word_links
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Per-user custom word list (single list per user)
CREATE TABLE public.user_word_list (
  user_id UUID PRIMARY KEY,
  words TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_word_list ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their word list"
ON public.user_word_list
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can upsert their word list (insert)"
ON public.user_word_list
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their word list"
ON public.user_word_list
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their word list"
ON public.user_word_list
FOR DELETE
USING (auth.uid() = user_id);

CREATE TRIGGER set_user_word_list_updated_at
BEFORE UPDATE ON public.user_word_list
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Per-user blacklist (single blacklist per user)
CREATE TABLE public.user_blacklist (
  user_id UUID PRIMARY KEY,
  words TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_blacklist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their blacklist"
ON public.user_blacklist
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can upsert their blacklist (insert)"
ON public.user_blacklist
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their blacklist"
ON public.user_blacklist
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their blacklist"
ON public.user_blacklist
FOR DELETE
USING (auth.uid() = user_id);

CREATE TRIGGER set_user_blacklist_updated_at
BEFORE UPDATE ON public.user_blacklist
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();