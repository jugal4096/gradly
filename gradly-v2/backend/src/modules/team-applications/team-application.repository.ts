import { pool } from "../../config/database";

export type TeamRole = "CO_DEVELOPER" | "ADMIN" | "INSTITUTE_ADMIN";
export type TeamApplicationStatus = "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";

export interface TeamApplicationInput {
  userId: string;
  role: TeamRole;
  fullName: string;
  email: string;
  mobileNumber: string;
  institution: string;
  department?: string | null;
  course?: string | null;
  studyYear?: string | null;
  city?: string | null;
  linkedinUrl?: string | null;
  applicationData: Record<string, string>;
}

export async function findApplicant(firebaseUid: string) {
  const result = await pool.query(
    `SELECT id, email, active, deleted_at
       FROM public.users
      WHERE firebase_uid = $1
      LIMIT 1`,
    [firebaseUid]
  );
  return result.rows[0] ?? null;
}

export async function createTeamApplication(input: TeamApplicationInput) {
  const result = await pool.query(
    `INSERT INTO public.team_applications (
       user_id, role, full_name, email, mobile_number, institution,
       department, course, study_year, city, linkedin_url, application_data
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb)
     RETURNING id, role, full_name, email, status, created_at`,
    [
      input.userId, input.role, input.fullName, input.email, input.mobileNumber,
      input.institution, input.department ?? null, input.course ?? null,
      input.studyYear ?? null, input.city ?? null, input.linkedinUrl ?? null,
      JSON.stringify(input.applicationData),
    ]
  );
  return result.rows[0];
}

export async function listTeamApplicationsForUser(userId: string) {
  const result = await pool.query(
    `SELECT id, role, full_name, email, status, review_note, reviewed_at, created_at, updated_at
       FROM public.team_applications
      WHERE user_id = $1
      ORDER BY created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function listAllTeamApplications(
  status?: TeamApplicationStatus,
  role?: TeamRole
) {
  const values: unknown[] = [];
  const where: string[] = [];
  if (status) {
    values.push(status);
    where.push(`status = $${values.length}`);
  }
  if (role) {
    values.push(role);
    where.push(`role = $${values.length}`);
  }
  const result = await pool.query(
    `SELECT ta.*, u.display_name AS account_name, u.email AS account_email
       FROM public.team_applications ta
       LEFT JOIN public.users u ON u.id = ta.user_id
       ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY
        CASE ta.status WHEN 'PENDING' THEN 0 WHEN 'UNDER_REVIEW' THEN 1 ELSE 2 END,
        ta.created_at DESC`,
    values
  );
  return result.rows;
}

export async function reviewTeamApplication(
  applicationId: string,
  status: Exclude<TeamApplicationStatus, "PENDING">,
  reviewNote: string | null,
  superAdminId: string
) {
  const result = await pool.query(
    `UPDATE public.team_applications
        SET status = $2,
            review_note = $3,
            reviewed_by = $4,
            reviewed_at = NOW(),
            updated_at = NOW()
      WHERE id = $1
      RETURNING id, role, full_name, email, status, review_note, reviewed_at, updated_at`,
    [applicationId, status, reviewNote, superAdminId]
  );
  return result.rows[0] ?? null;
}
