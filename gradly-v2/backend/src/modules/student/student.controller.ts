import { Response } from "express";
import { pool } from "../../config/database";
import { AuthenticatedRequest } from "../../middleware/auth.middleware";
import { createProfile, getStudentProfile, updateProfile } from "./student.service";
import { getGradlyUserByFirebaseUid } from "../auth/auth.service";
import { StudentProfileValidationError, validateStudentProfileConfiguration } from "./student-profile-validation.service";
import { hasConfirmedAcademicIdentityChanged } from "./student-profile-identity";
import { firebaseAuth } from "../../config/firebase-admin";

async function resolveStudentUser(req: AuthenticatedRequest, res: Response) {
  if (!req.firebaseUser) {
    res.status(401).json({ message: "User is not authenticated." });
    return null;
  }
  const user = await getGradlyUserByFirebaseUid(req.firebaseUser.uid);
  if (!user) {
    res.status(404).json({ message: "Gradly user account was not found. Please synchronize your account first." });
    return null;
  }
  return user;
}

function readProfilePayload(body: Record<string, unknown>) {
  const {
    institutionId, curriculumId, admissionModeId, admissionModeName, studentIdentifier,
    admissionYear, currentSemesterNumber, graduationYear, targetCgpa, predictedSemesterNumber, academicGapYears,
  } = body;
  const academicProfileConfirmed = body.academicProfileConfirmed === true;
  const pendingBacklogCount = body.pendingBacklogCount === undefined || body.pendingBacklogCount === null
    ? null : Number(body.pendingBacklogCount);
  const academicStatus = body.academicStatus ?? "ENROLLED";
  const parsedPredictedSemester = predictedSemesterNumber === undefined || predictedSemesterNumber === null || predictedSemesterNumber === "" ? null : Number(predictedSemesterNumber);
  const parsedGapYears = academicGapYears === undefined || academicGapYears === null || academicGapYears === "" ? null : Number(academicGapYears);
  if (
    !academicProfileConfirmed ||
    typeof institutionId !== "string" || !institutionId ||
    typeof curriculumId !== "string" || !curriculumId ||
    typeof studentIdentifier !== "string" || !studentIdentifier.trim() ||
    !Number.isInteger(Number(admissionYear)) ||
    Number(admissionYear) < 1900 ||
    !["ENROLLED", "AWAITING_RESULTS", "PENDING_BACKLOGS", "APPROVED_EXTENSION", "GRADUATED"].includes(String(academicStatus)) ||
    Number(admissionYear) > new Date().getFullYear() ||
    (parsedPredictedSemester !== null && (!Number.isInteger(parsedPredictedSemester) || parsedPredictedSemester < 1 || parsedPredictedSemester > 20)) ||
    (parsedGapYears !== null && (!Number.isInteger(parsedGapYears) || parsedGapYears < 0 || parsedGapYears > 10)) ||
    (currentSemesterNumber !== null && currentSemesterNumber !== undefined &&
      (!Number.isInteger(Number(currentSemesterNumber)) || Number(currentSemesterNumber) < 1 || Number(currentSemesterNumber) > 20)) ||
    (academicStatus !== "GRADUATED" && (currentSemesterNumber === null || currentSemesterNumber === undefined))
  ) return null;

  if (body.pendingBacklogCount !== undefined && body.pendingBacklogCount !== null &&
      (!Number.isInteger(pendingBacklogCount) || Number(pendingBacklogCount) < 0 || Number(pendingBacklogCount) > 100)) return null;

  const parsedTarget = targetCgpa === undefined || targetCgpa === null || targetCgpa === ""
    ? null : Number(targetCgpa);
  if (parsedTarget !== null && (!Number.isFinite(parsedTarget) || parsedTarget < 0 || parsedTarget > 10)) return null;

  return {
    institutionId, curriculumId,
    admissionModeId: typeof admissionModeId === "string" && admissionModeId ? admissionModeId : null,
    admissionModeName: typeof admissionModeName === "string" ? admissionModeName : null,
    studentIdentifier: String(studentIdentifier).trim().toUpperCase(), admissionYear: Number(admissionYear),
    currentSemesterNumber: currentSemesterNumber === null || currentSemesterNumber === undefined ? null : Number(currentSemesterNumber),
    academicStatus: String(academicStatus),
    graduationYear: graduationYear === undefined || graduationYear === null || graduationYear === ""
      ? null : Number(graduationYear),
    targetCgpa: parsedTarget,
    academicProfileConfirmed,
    pendingBacklogCount,
    predictedSemesterNumber: parsedPredictedSemester,
    academicGapYears: parsedGapYears,
    academicProfileOverrides: body.academicProfileOverrides && typeof body.academicProfileOverrides === "object" && !Array.isArray(body.academicProfileOverrides) ? body.academicProfileOverrides : {},
  };
}

/** Promote a confirmed student profile by exactly one semester during the January/July window. */
export async function promoteCurrentSemester(req: AuthenticatedRequest, res: Response) {
  try {
    const user = await resolveStudentUser(req, res);
    if (!user) return;
    const requested = Number(req.body?.currentSemesterNumber);
    const month = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", month: "numeric" }).format(new Date()));
    if (month !== 1 && month !== 7) {
      return res.status(403).json({ code: "SEMESTER_PROMOTION_CLOSED", message: "Semester promotion is available only in January and July, after the December and June examination cycles." });
    }
    if (!Number.isInteger(requested) || requested < 2 || requested > 12) {
      return res.status(400).json({ message: "Select a valid next semester." });
    }
    const result = await pool.query(
      `UPDATE public.student_profiles sp
       SET current_semester_number = $2, updated_at = NOW()
       FROM public.users u, public.curricula c
       WHERE sp.user_id = u.id AND u.id = $1 AND u.active = TRUE
         AND u.deleted_at IS NULL AND u.role = 'STUDENT' AND sp.curriculum_id = c.id
         AND sp.academic_profile_confirmed IS TRUE
         AND sp.academic_status <> 'GRADUATED'
         AND $2 = sp.current_semester_number + 1
         AND $2 <= COALESCE(c.total_semesters, 12)
       RETURNING sp.id, sp.current_semester_number`,
      [user.id, requested]
    );
    if (!result.rowCount) {
      return res.status(409).json({ code: "SEMESTER_PROMOTION_NOT_ALLOWED", message: "You can move forward by exactly one semester only during the January/July promotion window. Your academic identity remains locked." });
    }
    await pool.query(
      `INSERT INTO public.audit_logs
       (actor_type, actor_id, actor_role, action, entity_table, entity_id, metadata)
       VALUES ('STUDENT', $1, 'STUDENT', 'STUDENT_SEMESTER_PROMOTED', 'student_profiles', $2, $3::jsonb)`,
      [user.id, result.rows[0].id, JSON.stringify({ currentSemesterNumber: requested, promotionWindow: month === 1 ? "JANUARY" : "JULY" })]
    );
    return res.status(200).json({ message: "Semester updated. Your academic profile is locked again.", currentSemesterNumber: requested, locked: true });
  } catch (error) {
    console.error("Semester promotion failed:", error);
    return res.status(500).json({ message: "Unable to update your current semester." });
  }
}

export async function getProfile(req: AuthenticatedRequest, res: Response) {
  try {
    const user = await resolveStudentUser(req, res);
    if (!user) return;
    const profile = await getStudentProfile(user.id);
    return res.status(200).json({ profile });
  } catch (error) {
    console.error("Failed to get student profile:", error);
    return res.status(500).json({ message: "Failed to get student profile." });
  }
}

export async function createStudentProfileController(req: AuthenticatedRequest, res: Response) {
  try {
    const user = await resolveStudentUser(req, res);
    if (!user) return;
    const payload = readProfilePayload(req.body ?? {});
    if (!payload) return res.status(400).json({ message: "Invalid or missing student profile fields." });
    const predictedSemesterNumber = await validateStudentProfileConfiguration(payload);
    const profile = await createProfile({ ...payload, predictedSemesterNumber, userId: user.id });
    return res.status(201).json({ message: "Student profile created successfully.", profile });
  } catch (error) {
    if (error instanceof StudentProfileValidationError) return res.status(400).json({ success:false, code:error.code, message:error.message });
    if ((error as { code?: string })?.code === "23505") return res.status(409).json({ success:false, code:"ENROLLMENT_ALREADY_CLAIMED", message:"This enrollment number is already linked to another Gradly account. Submit an enrollment grievance if this is your legitimate enrollment number." });
    if (error instanceof Error && error.message === "Student profile already exists.") {
      return res.status(409).json({ message: error.message });
    }
    console.error("Failed to create student profile:", error);
    return res.status(500).json({ message: "Failed to create student profile." });
  }
}

export async function updateStudentProfileController(req: AuthenticatedRequest, res: Response) {
  try {
    const user = await resolveStudentUser(req, res);
    if (!user) return;
    const payload = readProfilePayload(req.body ?? {});
    if (!payload) return res.status(400).json({ message: "Invalid or missing student profile fields." });
    const existingProfile = await getStudentProfile(user.id);
    if (!existingProfile) return res.status(404).json({ message: "Student profile not found." });
    if (existingProfile.academic_profile_confirmed === true) {
      if (hasConfirmedAcademicIdentityChanged(existingProfile, payload)) {
        return res.status(409).json({
          success:false,
          code:"ACADEMIC_IDENTITY_LOCKED",
          message:"Your confirmed institution, programme, branch, scheme, enrollment number, admission year and admission mode are locked. Submit an enrollment grievance for an official correction.",
        });
      }
      payload.academicProfileConfirmed = true;
      payload.academicProfileOverrides = existingProfile.academic_profile_overrides &&
        typeof existingProfile.academic_profile_overrides === "object" &&
        !Array.isArray(existingProfile.academic_profile_overrides)
        ? existingProfile.academic_profile_overrides
        : {};
    }
    const isSameSavedAcademicIdentity = existingProfile.institution_id === payload.institutionId && existingProfile.curriculum_id === payload.curriculumId;
    const predictedSemesterNumber = await validateStudentProfileConfiguration(payload, { allowExistingProfile: isSameSavedAcademicIdentity });
    const profile = await updateProfile({ ...payload, predictedSemesterNumber, userId: user.id });
    if (!profile) {
      return res.status(409).json({
        success:false,
        code:"ACADEMIC_IDENTITY_LOCKED",
        message:"Your confirmed academic identity changed during this update. Reload your profile and submit an enrollment grievance for any official correction.",
      });
    }
    return res.status(200).json({ message: "Student profile updated successfully.", profile });
  } catch (error) {
    if (error instanceof StudentProfileValidationError) return res.status(400).json({ success:false, code:error.code, message:error.message });
    if ((error as { code?: string })?.code === "23505") return res.status(409).json({ success:false, code:"ENROLLMENT_ALREADY_CLAIMED", message:"This enrollment number is already linked to another Gradly account. Submit an enrollment grievance if this is your legitimate enrollment number." });
    if (error instanceof Error && error.message === "Student profile not found.") {
      return res.status(404).json({ message: error.message });
    }
    console.error("Failed to update student profile:", error);
    return res.status(500).json({ message: "Failed to update student profile." });
  }
}



/** Permanently delete a student's Gradly account and account-owned records. */
export async function deleteOwnStudentAccount(req: AuthenticatedRequest, res: Response) {
  const firebaseUid = req.firebaseUser?.uid;
  if (!firebaseUid) return res.status(401).json({ message: "User is not authenticated." });

  let stage = "acquire_database_connection";
  let transactionStarted = false;
  const client = await pool.connect();
  try {
    stage = "begin_transaction";
    await client.query("BEGIN");
    transactionStarted = true;

    stage = "find_student_account";
    const account = await client.query(
      `SELECT id, role FROM public.users WHERE firebase_uid = $1 FOR UPDATE`,
      [firebaseUid]
    );
    if (!account.rowCount || account.rows[0].role !== "STUDENT") {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "Student account was not found." });
    }
    const userId = account.rows[0].id;

    stage = "delete_student_semester_courses";
    await client.query(
      `DELETE FROM public.student_semester_courses
       WHERE student_semester_id IN (
         SELECT ss.id FROM public.student_semesters ss
         JOIN public.student_profiles sp ON sp.id = ss.student_profile_id
         WHERE sp.user_id = $1
       )`, [userId]
    );

    stage = "delete_student_semesters";
    await client.query(
      `DELETE FROM public.student_semesters
       WHERE student_profile_id IN (SELECT id FROM public.student_profiles WHERE user_id = $1)`,
      [userId]
    );

    const ownedAdminIds = `SELECT id FROM public.admins
      WHERE user_id = $1
         OR application_id IN (
           SELECT id FROM public.admin_applications WHERE user_id = $1
         )`;

    // These historical admin records have RESTRICT foreign keys and must be
    // removed before the corresponding admin rows.
    for (const [table, column] of [
      ["admin_graduation_date_changes", "admin_id"],
      ["admin_messages", "admin_id"],
      ["admin_password_reset_requests", "admin_id"],
      ["platform_requests", "requester_admin_id"],
    ] as const) {
      stage = `delete_owned_${table}`;
      await client.query(
        `DELETE FROM public."${table}" WHERE "${column}" IN (${ownedAdminIds})`,
        [userId]
      );
    }

    stage = "delete_owned_admins";
    await client.query(
      `DELETE FROM public.admins
       WHERE user_id = $1
          OR application_id IN (
            SELECT id FROM public.admin_applications WHERE user_id = $1
          )`,
      [userId]
    );

    stage = "discover_user_foreign_keys";
    const ownedReferences = await client.query<{
      table_schema: string; table_name: string; column_name: string;
    }>(
      `SELECT child_ns.nspname AS table_schema,
              child.relname AS table_name,
              child_att.attname AS column_name
       FROM pg_constraint fk
       JOIN pg_class parent ON parent.oid = fk.confrelid
       JOIN pg_namespace parent_ns ON parent_ns.oid = parent.relnamespace
       JOIN pg_class child ON child.oid = fk.conrelid
       JOIN pg_namespace child_ns ON child_ns.oid = child.relnamespace
       JOIN LATERAL unnest(fk.conkey) WITH ORDINALITY AS child_key(attnum, ord) ON TRUE
       JOIN LATERAL unnest(fk.confkey) WITH ORDINALITY AS parent_key(attnum, ord)
         ON parent_key.ord = child_key.ord
       JOIN pg_attribute child_att
         ON child_att.attrelid = child.oid AND child_att.attnum = child_key.attnum
       JOIN pg_attribute parent_att
         ON parent_att.attrelid = parent.oid AND parent_att.attnum = parent_key.attnum
       WHERE fk.contype = 'f'
         AND parent_ns.nspname = 'public'
         AND parent.relname = 'users'
         AND parent_att.attname = 'id'
         AND child_ns.nspname = 'public'
         AND child.relname <> 'users'
       ORDER BY child.relname, child_att.attname`
    );

    for (const reference of ownedReferences.rows) {
      const schema = reference.table_schema.replace(/"/g, '""');
      const table = reference.table_name.replace(/"/g, '""');
      const column = reference.column_name.replace(/"/g, '""');
      stage = `delete_user_reference:${reference.table_schema}.${reference.table_name}.${reference.column_name}`;
      await client.query(
        `DELETE FROM "${schema}"."${table}" WHERE "${column}"::text = $1::text`,
        [userId]
      );
    }

    stage = "delete_remaining_audit_logs";
    // Older audit rows may use the legacy actor_id/entity_id fields.
    await client.query(
      `DELETE FROM public.audit_logs
       WHERE actor_id::text = $1::text OR entity_id::text = $1::text`,
      [userId]
    );

    stage = "delete_user_row";
    await client.query("DELETE FROM public.users WHERE id = $1", [userId]);

    stage = "commit_database_deletion";
    await client.query("COMMIT");
    transactionStarted = false;

    // The database deletion is authoritative. A Firebase Admin SDK outage must
    // not roll back or misreport a completed permanent database erasure.
    stage = "delete_firebase_identity";
    try {
      await firebaseAuth.deleteUser(firebaseUid);
    } catch (authError) {
      const code = (authError as { code?: string })?.code;
      if (code !== "auth/user-not-found") {
        console.error("Gradly account data was deleted, but Firebase identity cleanup failed:", {
          code,
          message: authError instanceof Error ? authError.message : String(authError),
        });
      }
    }

    return res.status(200).json({
      message: "Your Gradly account and associated student data have been permanently deleted.",
      deleted: true,
      permanentlyDeleted: true,
    });
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Account deletion transaction rollback failed:", rollbackError);
      }
    }
    const dbError = error as {
      code?: string; constraint?: string; message?: string; detail?: string;
    };
    console.error("Student permanent account deletion failed:", {
      stage,
      code: dbError?.code,
      constraint: dbError?.constraint,
      message: dbError?.message || String(error),
      detail: dbError?.detail,
      stack: error instanceof Error ? error.stack : undefined,
    });
    const response: Record<string, unknown> = {
      message: "Unable to permanently delete your account. Please try again.",
    };
    if (process.env.NODE_ENV !== "production") {
      response.debug = {
        stage,
        code: dbError?.code,
        constraint: dbError?.constraint,
        detail: dbError?.detail,
        reason: dbError?.message || String(error),
      };
    }
    return res.status(500).json(response);
  } finally {
    client.release();
  }
}
