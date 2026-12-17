-- Allow Super Admin to review student feedback forwarded from the Settings Centre.
ALTER TABLE public.student_syllabus_feedback
  ADD COLUMN IF NOT EXISTS reviewed_by_super_admin_id UUID
  REFERENCES public.super_admins(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_student_syllabus_feedback_forwarded
  ON public.student_syllabus_feedback (status, created_at DESC)
  WHERE status = 'FORWARDED';
