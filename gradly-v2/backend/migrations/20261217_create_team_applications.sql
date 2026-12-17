CREATE TABLE IF NOT EXISTS public.team_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('CO_DEVELOPER', 'ADMIN', 'INSTITUTE_ADMIN')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile_number TEXT NOT NULL,
  institution TEXT NOT NULL,
  department TEXT,
  course TEXT,
  study_year TEXT,
  city TEXT,
  linkedin_url TEXT,
  application_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED')),
  review_note TEXT,
  reviewed_by UUID REFERENCES public.super_admins(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_team_applications_status_created
  ON public.team_applications (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_team_applications_role_created
  ON public.team_applications (role, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_team_applications_user_created
  ON public.team_applications (user_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_team_applications_open_user_role
  ON public.team_applications (user_id, role)
  WHERE status IN ('PENDING', 'UNDER_REVIEW');

-- Applications contain personal contact details and must never be exposed
-- through the public Supabase Data API. The trusted backend uses its server-side
-- PostgreSQL connection; no client-facing RLS policies are created.
ALTER TABLE public.team_applications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.team_applications FROM anon, authenticated;
