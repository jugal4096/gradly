import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { firebaseAuth } from "../../config/firebase-admin";
import { AuthenticatedRequest } from "../../middleware/auth.middleware";
import { sendSignupOtp, verifySignupOtp } from "./email-otp.service";

const proofSecret = () => process.env.EMAIL_OTP_TOKEN_SECRET || process.env.FIREBASE_PRIVATE_KEY || "";

export async function requestSignupOtp(req: Request, res: Response) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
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
    if (!email || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Enter your email and the 6-digit OTP." });
    }
    await verifySignupOtp(email, code);
    const proof = jwt.sign({ email, purpose: "gradly-email-otp" }, proofSecret(), { expiresIn: "10m" });
    return res.status(200).json({ proof, message: "Email verified. You can now create your account." });
  } catch (error) {
    const status = Number((error as { status?: number }).status) || 500;
    return res.status(status).json({ message: error instanceof Error ? error.message : "OTP verification failed." });
  }
}

export async function confirmSignupEmailOtp(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.firebaseUser?.uid || !req.firebaseUser.email) {
      return res.status(401).json({ message: "Sign-in is required to complete account verification." });
    }
    const proof = String(req.body?.proof || "");
    const claims = jwt.verify(proof, proofSecret()) as { email?: string; purpose?: string };
    if (claims.purpose !== "gradly-email-otp" || claims.email?.toLowerCase() !== req.firebaseUser.email.toLowerCase()) {
      return res.status(403).json({ message: "Email verification proof is invalid or does not match this account." });
    }
    await firebaseAuth.updateUser(req.firebaseUser.uid, { emailVerified: true });
    return res.status(200).json({ message: "Email verified successfully." });
  } catch (error) {
    console.error("Signup email OTP confirmation failed:", error);
    return res.status(400).json({ message: "Could not confirm email verification. Please restart registration." });
  }
}
