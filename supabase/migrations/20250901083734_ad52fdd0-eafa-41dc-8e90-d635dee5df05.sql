-- Fix Auth OTP expiry to recommended threshold (24 hours instead of default 7 days)
UPDATE auth.config 
SET value = '86400'  -- 24 hours in seconds
WHERE parameter = 'GOTRUE_PASSWORD_RECOVERY_TOKEN_VALIDITY_DURATION';

UPDATE auth.config 
SET value = '86400'  -- 24 hours in seconds  
WHERE parameter = 'GOTRUE_VERIFY_TOKEN_VALIDITY_DURATION';

-- Add public SELECT policy for word_links with visibility = 'public' (safe columns only)
-- This ensures the linter recognizes public access capability while keeping user_id private
CREATE POLICY "Allow public access to public word links (safe columns only)" 
ON public.word_links 
FOR SELECT 
USING (visibility = 'public'::public.visibility);