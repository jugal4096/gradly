-- GECA Civil Engineering NEP: seed CEIKS1001 (Ancient Water Management Practices).
-- Official result PDF (ESE Nov-Dec 2025), Civil Engineering 2023-24 NEP, Semester I:
-- https://geca.ac.in/pdf/result/2017/1%29Civil%20Engineering/CIVIL%20ENGINEERING-2023-24%20%28%20NEP%29%20%20I%20SEM.pdf
-- The result PDF pairs CEIKS1001 with the title and identifies FIRST YEAR / Semester I.
-- GECA Civil NEP curriculum page 5 lists Indian Knowledge System in Semester I for 2 credits:
-- https://geca.ac.in/pdf/curriculum/UG/civil/NEP_FYCIVIL.pdf
-- Existing GECA Civil NEP curriculum ID is from 20261122_map_geca_civil_programme_electives.sql.
-- Applying this migration in Supabase is separate from committing it to GitHub.

BEGIN;

WITH curriculum_context AS (
  SELECT c.id AS curriculum_id, c.institution_id, sem.id AS semester_id
  FROM public.curricula c
  JOIN public.semesters sem ON sem.curriculum_id=c.id AND sem.semester_number=1
  WHERE c.id='61c84dee-22b4-5094-a6ec-ac192e6d5b18'::uuid
), subject_row AS (
  INSERT INTO public.subjects (
    id, institution_id, canonical_code, canonical_name, active, created_at, updated_at
  )
  SELECT
    md5('GECA-SUBJECT:CEIKS1001')::uuid,
    cc.institution_id,
    'CEIKS1001',
    'Ancient Water Management Practices',
    TRUE,
    NOW(),
    NOW()
  FROM curriculum_context cc
  ON CONFLICT (id) DO UPDATE SET
    canonical_code=EXCLUDED.canonical_code,
    canonical_name=EXCLUDED.canonical_name,
    active=TRUE,
    updated_at=NOW()
  RETURNING id, institution_id
)
INSERT INTO public.curriculum_subjects (
  id, curriculum_id, semester_id, subject_id,
  course_code, course_name, credits, course_type,
  mandatory, active, course_id, created_at, updated_at
)
SELECT
  md5(cc.curriculum_id::text || ':1:CEIKS1001')::uuid,
  cc.curriculum_id,
  cc.semester_id,
  sr.id,
  'CEIKS1001',
  'Ancient Water Management Practices',
  2,
  'THEORY',
  TRUE,
  TRUE,
  'CEIKS1001',
  NOW(),
  NOW()
FROM curriculum_context cc
JOIN subject_row sr ON sr.institution_id=cc.institution_id
ON CONFLICT (curriculum_id, semester_id, course_code)
DO UPDATE SET
  subject_id=EXCLUDED.subject_id,
  course_name=EXCLUDED.course_name,
  credits=EXCLUDED.credits,
  course_type=EXCLUDED.course_type,
  mandatory=TRUE,
  active=TRUE,
  course_id=EXCLUDED.course_id,
  updated_at=NOW();

COMMIT;
