CREATE TABLE IF NOT EXISTS public.email_password_reset_otps (
  email TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 5),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  used_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS email_password_reset_otps_expires_at_idx ON public.email_password_reset_otps (expires_at);
DELETE FROM public.email_password_reset_otps WHERE expires_at < NOW() - INTERVAL '1 day';
