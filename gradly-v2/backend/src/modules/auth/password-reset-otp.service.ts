import nodemailer from "nodemailer";
import bcrypt from "bcrypt";
import { randomInt } from "node:crypto";
import { pool } from "../../config/database";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: process.env.SMTP_SECURE
    ? String(process.env.SMTP_SECURE).toLowerCase() === "true"
    : Number(process.env.SMTP_PORT || 465) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
});

export async function sendPasswordResetOtp(email: string) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD) throw new Error("Email delivery is not configured on the Gradly backend.");
  const normalizedEmail = email.trim().toLowerCase();
  const recent = await pool.query("SELECT 1 FROM public.email_password_reset_otps WHERE email = $1 AND sent_at > NOW() - INTERVAL '60 seconds'", [normalizedEmail]);
  if (recent.rowCount) throw Object.assign(new Error("Please wait 60 seconds before requesting another OTP."), { status: 429 });
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const codeHash = await bcrypt.hash(code, 10);
  await pool.query(
    \`INSERT INTO public.email_password_reset_otps (email, code_hash, expires_at, attempts, sent_at, verified_at, used_at)
     VALUES ($1, $2, NOW() + INTERVAL '10 minutes', 0, NOW(), NULL, NULL)
     ON CONFLICT (email) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at,
       attempts = 0, sent_at = NOW(), verified_at = NULL, used_at = NULL\`,
    [normalizedEmail, codeHash]
  );
  await transporter.sendMail({
    from: process.env.SMTP_FROM || \`"Gradly" <\${SMTP_USER}>\`,
    to: normalizedEmail,
    subject: "Your Gradly password reset code",
    text: \`Your Gradly password reset code is \${code}. It expires in 10 minutes. If you did not request this code, ignore this email.\`,
    html: \`<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#202944"><h2>Reset your Gradly password</h2><p>Use this one-time code to verify your email and choose a new password.</p><div style="font-size:32px;font-weight:800;letter-spacing:9px;padding:18px;background:#f3f5ff;border-radius:12px;text-align:center">\${code}</div><p>This code expires in <b>10 minutes</b>. Never share it with anyone.</p><p style="color:#7b859b">Gradly · Your academic world, in one place.</p></div>\`,
  });
}

export async function verifyPasswordResetCode(email: string, code: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const result = await pool.query("SELECT code_hash, expires_at, attempts FROM public.email_password_reset_otps WHERE email = $1 AND used_at IS NULL", [normalizedEmail]);
  const row = result.rows[0];
  if (!row || new Date(row.expires_at).getTime() <= Date.now()) throw Object.assign(new Error("That OTP has expired. Request a new code."), { status: 400 });
  if (Number(row.attempts) >= 5) throw Object.assign(new Error("Too many incorrect attempts. Request a new OTP."), { status: 429 });
  if (!(await bcrypt.compare(code, row.code_hash))) {
    await pool.query("UPDATE public.email_password_reset_otps SET attempts = attempts + 1 WHERE email = $1", [normalizedEmail]);
    throw Object.assign(new Error("Incorrect OTP. Please check the code and try again."), { status: 400 });
  }
  await pool.query("UPDATE public.email_password_reset_otps SET verified_at = NOW() WHERE email = $1", [normalizedEmail]);
}

export async function consumePasswordResetProof(email: string) {
  const result = await pool.query(
    \`UPDATE public.email_password_reset_otps SET used_at = NOW()
     WHERE email = $1 AND verified_at IS NOT NULL AND expires_at > NOW() AND used_at IS NULL
     RETURNING email\`,
    [email.trim().toLowerCase()]
  );
  return Boolean(result.rowCount);
}
