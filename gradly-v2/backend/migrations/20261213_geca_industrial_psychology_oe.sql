-- Register GECA B.Tech NEP Semester III open elective found in official result PDFs.
-- Industrial Psychology is a 3-credit Mechanical Engineering open elective also
-- selected by Civil students; keep the official course code in the Civil curriculum
-- registry so Ultra Testing and student result sync do not flag it as NEW.
INSERT INTO public.discovered_result_subjects
  (curriculum_id, course_code, course_name, course_category, credits,
   credit_status, source, semester_number)
SELECT
  '61c84dee-22b4-5094-a6ec-ac192e6d5b18'::uuid,
  'MEOEC2010',
  'Industrial Psychology',
  'OE',
  3,
  'SUPER_ADMIN_VERIFIED',
  'GECA_OFFICIAL_RESULT_PDFS_AND_GECA_NEP_OE_CATALOGUE',
  3
WHERE EXISTS (
  SELECT 1
  FROM public.semesters
  WHERE curriculum_id = '61c84dee-22b4-5094-a6ec-ac192e6d5b18'::uuid
    AND semester_number = 3
)
ON CONFLICT (curriculum_id, course_code)
DO UPDATE SET
  course_name = EXCLUDED.course_name,
  course_category = EXCLUDED.course_category,
  credits = EXCLUDED.credits,
  credit_status = EXCLUDED.credit_status,
  source = EXCLUDED.source,
  semester_number = EXCLUDED.semester_number,
  updated_at = now();
