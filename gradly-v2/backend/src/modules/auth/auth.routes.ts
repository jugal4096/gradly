import { Router } from "express";
import { listStudentNotifications, markStudentNotificationRead } from "./student-notifications.controller";
import {
  authenticateFirebaseToken,
  authenticateFirebaseTokenForAdminApplication,
} from "../../middleware/auth.middleware";
import {
  getCurrentGradlyUser,
  syncAuthUser,
} from "./auth.controller";
import {
  requestSignupOtp,
  verifySignupEmailOtp,
  confirmSignupEmailOtp,
  requestPasswordResetOtp,
  verifyPasswordResetOtp,
  confirmPasswordResetOtp,
} from "./email-otp.controller";

const router = Router();

router.post("/email-otp/request", requestSignupOtp);
router.post("/email-otp/verify", verifySignupEmailOtp);
router.post("/password-reset/request", requestPasswordResetOtp);
router.post("/password-reset/verify", verifyPasswordResetOtp);
router.post("/password-reset/confirm", confirmPasswordResetOtp);
router.post(
  "/email-otp/confirm",
  authenticateFirebaseTokenForAdminApplication,
  confirmSignupEmailOtp
);

// Allow disabled or previously deleted users to establish their Firebase identity
// for the Admin application flow. syncUser preserves active=false on existing users.
router.post(
  "/sync",
  authenticateFirebaseTokenForAdminApplication,
  syncAuthUser
);

router.get(
  "/me",
  authenticateFirebaseToken,
  getCurrentGradlyUser
);

router.get("/notifications", authenticateFirebaseToken, listStudentNotifications);
router.patch("/notifications/:notificationId/read", authenticateFirebaseToken, markStudentNotificationRead);

export default router;
