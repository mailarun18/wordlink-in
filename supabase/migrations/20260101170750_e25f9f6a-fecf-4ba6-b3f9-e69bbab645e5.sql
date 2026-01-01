-- Add CHECK constraint for URL protocol validation
ALTER TABLE public.word_links ADD CONSTRAINT valid_url_protocol CHECK (url ~* '^https?://');

-- Add URL length constraint
ALTER TABLE public.word_links ADD CONSTRAINT url_max_length CHECK (LENGTH(url) <= 2048);

-- Create validation trigger function for additional URL validation
CREATE OR REPLACE FUNCTION public.validate_url_format()
RETURNS TRIGGER AS $$
BEGIN
  -- Ensure only http/https protocols
  IF NEW.url !~* '^https?://' THEN
    RAISE EXCEPTION 'Only HTTP/HTTPS URLs are allowed';
  END IF;
  
  -- Prevent javascript:, data:, file: protocols (extra safety)
  IF NEW.url ~* '^(javascript|data|file|vbscript):' THEN
    RAISE EXCEPTION 'Dangerous URL protocol not allowed';
  END IF;
  
  -- Enforce URL length limit
  IF LENGTH(NEW.url) > 2048 THEN
    RAISE EXCEPTION 'URL exceeds maximum length of 2048 characters';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '';

-- Create trigger for URL validation on insert and update
CREATE TRIGGER check_url_format
BEFORE INSERT OR UPDATE ON public.word_links
FOR EACH ROW EXECUTE FUNCTION public.validate_url_format();