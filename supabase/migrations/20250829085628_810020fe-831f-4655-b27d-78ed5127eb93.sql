-- Add expiry_date column to word_links table
ALTER TABLE public.word_links 
ADD COLUMN expiry_date TIMESTAMP WITH TIME ZONE;

-- Create index for efficient expiry queries
CREATE INDEX idx_word_links_expiry_date ON public.word_links(expiry_date);

-- Update existing records to have a default expiry (7 days from creation for anonymous, 1 year for users)
UPDATE public.word_links 
SET expiry_date = CASE 
  WHEN user_id IS NULL THEN created_at + INTERVAL '7 days'
  ELSE created_at + INTERVAL '1 year'
END
WHERE expiry_date IS NULL;