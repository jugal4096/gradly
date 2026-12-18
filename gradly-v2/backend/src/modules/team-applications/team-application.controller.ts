import type { Request, Response } from "express";
import {
  createTeamApplication,
  findApplicant,
  listAllTeamApplications,
  listTeamApplicationsForUser,
  reviewTeamApplication,
  type TeamApplicationStatus,
  type TeamRole,
} from "./team-application.repository";

interface FirebaseRequest extends Request {
  firebaseUser?: { uid: string; email?: string };
}
interface SuperAdminRequest extends Request {
  superAdmin?: { superAdminId: string };
}

const ROLES = ["CO_DEVELOPER", "ADMIN", "INSTITUTE_ADMIN"] as const;
const STATUSES = ["PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED"] as const;

function text(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function validMobile(value: string) {
  return /^[6-9]\d{9}$/.test(value);
}
function validUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
function sendError(res: Response, message: string, status = 400) {
  return res.status(status).json({ success: false, message });
}

export async function submitTeamApplication(req: Request, res: Response) {
  try {
    const firebaseUser = (req as FirebaseRequest).firebaseUser;
    if (!firebaseUser?.uid) return sendError(res, "Sign in to submit an application.", 401);

    const applicant = await findApplicant(firebaseUser.uid);
    if (!applicant || applicant.active !== true || applicant.deleted_at) {
      return sendError(res, "Your active Gradly account could not be verified.", 403);
    }

    const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
    const role = text(body.role, 30) as TeamRole;
    const fullName = text(body.full_name, 120);
    const email = text(body.email, 180).toLowerCase();
    const mobileNumber = text(body.mobile_number, 20);
    const institution = text(body.institution, 180);
    const department = text(body.department, 120);
    const course = text(body.course, 120);
    const studyYear = text(body.study_year, 40);
    const city = text(body.city, 100);
    const linkedinUrl = text(body.linkedin_url, 500);
    const applicationData = body.application_data && typeof body.application_data === "object" && !Array.isArray(body.application_data)
      ? Object.fromEntries(Object.entries(body.application_data as Record<string, unknown>).map(([key, value]) => [key, text(value, 2000)]))
      : {};

    if (!ROLES.includes(role)) return sendError(res, "Select a valid Gradly team role.");
    if (!fullName || !email || !mobileNumber || !institution) {
      return sendError(res, "Name, email, mobile number and institution are required.");
    }
    if (!validEmail(email)) return sendError(res, "Enter a valid email address.");
    if (!validMobile(mobileNumber)) return sendError(res, "Enter a valid 10-digit Indian mobile number.");
    if (firebaseUser.email && firebaseUser.email.toLowerCase() !== email) {
      return sendError(res, "Use the email address linked to your signed-in Gradly account.", 403);
    }
    if (!validUrl(linkedinUrl)) return sendError(res, "LinkedIn URL must be a valid http(s) link.");
    if (!text(applicationData.motivation, 2000)) return sendError(res, "Tell us why you want to join Gradly.");

    if (role === "CO_DEVELOPER" && !text(applicationData.skills, 1000)) {
      return sendError(res, "Add your technical skills to continue.");
    }
    if (role === "ADMIN" && !text(applicationData.interests, 1000)) {
      return sendError(res, "Tell us which admin responsibilities interest you.");
    }
    if (role === "INSTITUTE_ADMIN" && !text(applicationData.position, 160)) {
      return sendError(res, "Tell us your role or position at the institution.");
    }

    const application = await createTeamApplication({
      userId: applicant.id,
      role,
      fullName,
      email,
      mobileNumber,
      institution,
      department: department || null,
      course: course || null,
      studyYear: studyYear || null,
      city: city || null,
      linkedinUrl: linkedinUrl || null,
      applicationData,
    });
    return res.status(201).json({
      success: true,
      message: "Your Gradly Team application has been submitted.",
      application,
    });
  } catch (error) {
    const candidate = error as { code?: string };
    if (candidate?.code === "23505") {
      return sendError(res, "You already have an active application for this role. You can track its status in this section.", 409);
    }
    console.error("Team application submission failed:", error);
    return sendError(res, "We could not submit your application right now. Please try again.", 500);
  }
}

export async function getMyTeamApplications(req: Request, res: Response) {
  try {
    const firebaseUser = (req as FirebaseRequest).firebaseUser;
    if (!firebaseUser?.uid) return sendError(res, "Sign in to view your applications.", 401);
    const applicant = await findApplicant(firebaseUser.uid);
    if (!applicant) return sendError(res, "Gradly account not found.", 404);
    const applications = await listTeamApplicationsForUser(applicant.id);
    return res.status(200).json({ success: true, applications });
  } catch (error) {
    console.error("Could not load team applications:", error);
    return sendError(res, "Unable to load your applications.", 500);
  }
}

export async function getTeamApplicationsForSuperAdmin(req: Request, res: Response) {
  try {
    if (!(req as SuperAdminRequest).superAdmin?.superAdminId) {
      return sendError(res, "Super Admin authentication required.", 401);
    }
    const rawStatus = req.query.status;
    const rawRole = req.query.role;
    if (rawStatus !== undefined && (typeof rawStatus !== "string" || !STATUSES.includes(rawStatus as TeamApplicationStatus))) {
      return sendError(res, "Invalid application status.");
    }
    if (rawRole !== undefined && (typeof rawRole !== "string" || !ROLES.includes(rawRole as TeamRole))) {
      return sendError(res, "Invalid application role.");
    }
    const applications = await listAllTeamApplications(
      rawStatus as TeamApplicationStatus | undefined,
      rawRole as TeamRole | undefined
    );
    return res.status(200).json({ success: true, applications });
  } catch (error) {
    console.error("Could not load Gradly Team applications:", error);
    return sendError(res, "Unable to load Gradly Team applications.", 500);
  }
}

export async function reviewTeamApplicationForSuperAdmin(req: Request, res: Response) {
  try {
    const superAdminId = (req as SuperAdminRequest).superAdmin?.superAdminId;
    if (!superAdminId) return sendError(res, "Super Admin authentication required.", 401);
    const applicationId = text(req.params.applicationId, 50);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(applicationId)) {
      return sendError(res, "Invalid application ID.");
    }
    const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
    const status = text(body.status, 30) as TeamApplicationStatus;
    if (!["UNDER_REVIEW", "APPROVED", "REJECTED"].includes(status)) {
      return sendError(res, "Choose Under Review, Approved or Rejected.");
    }
    const reviewNote = text(body.review_note, 2000) || null;
    const application = await reviewTeamApplication(applicationId, status as Exclude<TeamApplicationStatus, "PENDING">, reviewNote, superAdminId);
    if (!application) return sendError(res, "Application not found.", 404);
    return res.status(200).json({ success: true, message: "Application review updated.", application });
  } catch (error) {
    console.error("Could not review Gradly Team application:", error);
    return sendError(res, "Unable to update this application.", 500);
  }
}
