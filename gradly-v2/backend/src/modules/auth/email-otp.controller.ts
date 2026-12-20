import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { firebaseAuth } from "../../config/firebase-admin";
import {
  sendSignupOtp, verifySignupOtp,
} from "./email-otp.service";
import {
  sendPasswordResetOtp, verifyPasswordResetCode, consumePasswordResetProof,
} from "./password-reset-otp.service";

const proofSecret = () => process.env.EMAIL_OTP_TOKEN_SECRET || process.env.FIREBASE_PRIVATE_KEY || "";
const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export async function requestSignupOtp(req: Request, res: Response) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!validEmail(email)) return res.status(400).json({ message: "Enter a valid email address." });
    try {
      await firebaseAuth.getUserByEmail(email);
      return res.status(409).json({ message: "An account already exists with this email. Please log in." });
    } catch (error) {
      if ((error as { code?: string }).code !== "auth/user-not-found") throw error;
    }
    await sendSignupOtp(email);
    return res.status(200).json({ message: "A 6-digit verification code has been sent to your email." });
  } catch (error) {
    const status = Number((error as { status?: number }).status) || 500;
    return res.status(status).json({ message: error instanceof Error ? error.message : "Could not send verification code." });
  }
}

export async function verifySignupEmailOtp(req: Request, res: Response) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const code = String(req.body?.code || "").replace(/\D/g, "");
    if (!validEmail(email) || !/^\d{6}$/.test(code)) return res.status(400).json({ message: "Enter your email and the 6-digit OTP." });
    await verifySignupOtp(email, code);
    const proof = jwt.sign({ email, purpose: "gradly-email-otp" }, proofSecret(), { expiresIn: "10m" });
    return res.status(200).json({ proof, message: "Email verified. You can now create your account." });
  } catch (error) {
    const status = Number((error as { status?: number }).status) || 500;
    return res.status(status).json({ message: error instanceof Error ? error.message : "OTP verification failed." });
  }
}

export async function confirmSignupEmailOtp(req: Request, res: Response) {
  try {
    const firebaseUser = (req as Request & { firebaseUser?: { uid: string; email?: string } }).firebaseUser;
    if (!firebaseUser?.uid || !firebaseUser.email) return res.status(401).json({ message: "Sign-in is required to complete account verification." });
    const claims = jwt.verify(String(req.body?.proof || ""), proofSecret()) as { email?: string; purpose?: string };
    if (claims.purpose !== "gradly-email-otp" || claims.email?.toLowerCase() !== firebaseUser.email.toLowerCase()) {
      return res.status(403).json({ message: "Email verification proof is invalid or does not match this account." });
    }
    await firebaseAuth.updateUser(firebaseUser.uid, { emailVerified: true });
    return res.status(200).json({ message: "Email verified successfully." });
  } catch (error) {
    console.error("Signup email OTP confirmation failed:", error);
    return res.status(400).json({ message: "Could not confirm email verification. Please restart registration." });
  }
}

export async function requestPasswordResetOtp(req: Request, res: Response) {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!validEmail(email)) return res.status(400).json({ message: "Enter a valid email address." });
  try {
    try {
      await firebaseAuth.getUserByEmail(email);
      await sendPasswordResetOtp(email);
    } catch (error) {
      if ((error as { code?: string }).code !== "auth/user-not-found") throw error;
    }
    return res.status(200).json({ message: "If an account exists for this email, a reset code has been sent." });
  } catch (error) {
    const status = Number((error as { status?: number }).status) || 500;
    return res.status(status).json({ message: error instanceof Error ? error.message : "Could not send password reset code." });
  }
}

export async function verifyPasswordResetOtp(req: Request, res: Response) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const code = String(req.body?.code || "").replace(/\D/g, "");
    if (!validEmail(email) || !/^\d{6}$/.test(code)) return res.status(400).json({ message: "Enter your email and the 6-digit code." });
    await verifyPasswordResetCode(email, code);
    const proof = jwt.sign({ email, purpose: "gradly-password-reset" }, proofSecret(), { expiresIn: "10m" });
    return res.status(200).json({ proof, message: "Email verified. Choose a new password." });
  } catch (error) {
    const status = Number((error as { status?: number }).status) || 500;
    return res.status(status).json({ message: error instanceof Error ? error.message : "OTP verification failed." });
  }
}

export async function confirmPasswordResetOtp(req: Request, res: Response) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const claims = jwt.verify(String(req.body?.proof || ""), proofSecret()) as { email?: string; purpose?: string };
    if (!validEmail(email) || password.length < 6 || password.length > 128) return res.status(400).json({ message: "Choose a password between 6 and 128 characters." });
    if (claims.purpose !== "gradly-password-reset" || claims.email?.toLowerCase() !== email) return res.status(403).json({ message: "Password reset verification has expired. Request a new code." });
    const user = await firebaseAuth.getUserByEmail(email);
    // A successful one-time code proves control of this mailbox, including for
    // legacy accounts created before Gradly required verified email addresses.
    const consumed = await consumePasswordResetProof(email);
    if (!consumed) return res.status(400).json({ message: "This reset code has expired or was already used. Request a new code." });
    await firebaseAuth.updateUser(user.uid, { password, emailVerified: true });
    return res.status(200).json({ message: "Password updated successfully. You can now log in." });
  } catch (error) {
    const status = Number((error as { status?: number }).status) || 400;
    return res.status(status).json({ message: error instanceof Error ? error.message : "Could not reset password." });
  }
}
