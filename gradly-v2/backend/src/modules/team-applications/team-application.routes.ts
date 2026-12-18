import { Router } from "express";
import { authenticateFirebaseToken } from "../../middleware/auth.middleware";
import { authenticateSuperAdminToken } from "../../middleware/super-admin-auth.middleware";
import {
  getMyTeamApplications,
  getTeamApplicationsForSuperAdmin,
  reviewTeamApplicationForSuperAdmin,
  submitTeamApplication,
} from "./team-application.controller";

export const teamApplicationRoutes = Router();
export const superAdminTeamApplicationRoutes = Router();

teamApplicationRoutes.use(authenticateFirebaseToken);
teamApplicationRoutes.post("/", submitTeamApplication);
teamApplicationRoutes.get("/mine", getMyTeamApplications);

superAdminTeamApplicationRoutes.use(authenticateSuperAdminToken);
superAdminTeamApplicationRoutes.get("/", getTeamApplicationsForSuperAdmin);
superAdminTeamApplicationRoutes.patch("/:applicationId/review", reviewTeamApplicationForSuperAdmin);
