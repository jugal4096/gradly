import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";

const rotatingMessages = [
  "Make your academic journey count.",
  "Every semester is a fresh opportunity.",
  "Small steps today. Big achievements tomorrow.",
  "Track your progress. Celebrate every win.",
];

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="entry-google-glyph">
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.89c-.58 2.96-2.27 5.47-4.78 7.16l7.73 6C44.35 38.01 46.98 31.91 46.98 24.55Z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.82l-7.73-6c-2.14 1.44-4.88 2.3-8.17 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.94 23.94 0 0 0 0 21.56l7.98-6.19Z"/>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
    </svg>
  );
}

function friendlyAuthError(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === "auth/email-already-in-use") return "An account already exists with this email. Try logging in instead.";
  if (code === "auth/invalid-email") return "Please enter a valid email address.";
  if (code === "auth/weak-password") return "Choose a password with at least 6 characters.";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") return "Email or password is incorrect. Please try again.";
  if (code === "auth/too-many-requests") return "Too many attempts. Please wait a little and try again.";
  if (code === "auth/account-exists-with-different-credential") return "This email already has another sign-in method. Sign in with that method first.";
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function LoginPage() {
  const { user, loginWithGoogle, loginWithEmail, requestSignupOtp, verifySignupOtp, registerWithEmail, requestPasswordResetOtp, verifyPasswordResetOtp, confirmPasswordReset, linkPendingGoogleAccount, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signupStep, setSignupStep] = useState<"email" | "otp" | "password">("email");
  const [otp, setOtp] = useState("");
  const [otpProof, setOtpProof] = useState("");
  const [resetStep, setResetStep] = useState<"email" | "otp" | "password">("email");
  const [resetProof, setResetProof] = useState("");

  useEffect(() => {
    if (user) navigate("/academic-setup", { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    const timer = window.setInterval(() => setMessageIndex((index) => (index + 1) % rotatingMessages.length), 3600);
    return () => window.clearInterval(timer);
  }, []);

  async function handleGoogleLogin() {
    try {
      setError("");
      setNotice("");
      setLoggingIn(true);
      await loginWithGoogle();
      navigate("/academic-setup", { replace: true });
    } catch (loginError) {
      console.error(loginError);
      const code = (loginError as { code?: string })?.code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        // The user intentionally closed the Google sign-in window; keep the login page quiet.
        return;
      }
      if (code === "auth/account-exists-with-different-credential") {
        const googleEmail = String((loginError as { customData?: { email?: string } })?.customData?.email || "");
        if (googleEmail) setEmail(googleEmail);
        setMode("login");
        setNotice("This email already has a password account. Sign in with that password now; Gradly will connect Google to the same account.");
        setError("");
      } else {
        setError(friendlyAuthError(loginError));
      }
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    if (((mode === "register" && signupStep === "otp") || (mode === "reset" && resetStep === "otp")) && !/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    if ((mode === "register" && signupStep === "password") || (mode === "reset" && resetStep === "password")) {
      if (password.length < 6) {
        setError("Your password must contain at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("The passwords do not match.");
        return;
      }
    }

    try {
      setLoggingIn(true);
      if (mode === "reset" && resetStep === "email") {
        await requestPasswordResetOtp(email);
        setResetStep("otp");
        setNotice("If an account exists for this email, a 6-digit password reset code has been sent.");
      } else if (mode === "reset" && resetStep === "otp") {
        const proof = await verifyPasswordResetOtp(email, otp);
        setResetProof(proof);
        setResetStep("password");
        setNotice("Email verified. Choose your new password.");
      } else if (mode === "reset" && resetStep === "password") {
        await confirmPasswordReset(email, password, resetProof);
        setMode("login"); setResetStep("email"); setResetProof(""); setOtp(""); setPassword(""); setConfirmPassword("");
        setNotice("Your password has been changed. You can now log in.");
      } else if (mode === "register" && signupStep === "email") {
        await requestSignupOtp(email);
        setSignupStep("otp");
        setNotice("We sent a 6-digit verification code to " + email + ". It expires in 10 minutes.");
      } else if (mode === "register" && signupStep === "otp") {
        const proof = await verifySignupOtp(email, otp);
        setOtpProof(proof);
        setSignupStep("password");
        setNotice("Email verified. Now create a password for your Gradly account.");
      } else if (mode === "register") {
        await registerWithEmail(email, password, otpProof);
        setNotice("Your Gradly account is ready. You can now log in.");
        setMode("login");
        setSignupStep("email");
        setOtp("");
        setOtpProof("");
        setPassword("");
        setConfirmPassword("");
      } else {
        await loginWithEmail(email, password);
        await linkPendingGoogleAccount(email);
        navigate("/academic-setup", { replace: true });
      }
    } catch (authError) {
      console.error(authError);
      setError(friendlyAuthError(authError));
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleResendSignupOtp() {
    setError("");
    setNotice("");
    try {
      setLoggingIn(true);
      await requestSignupOtp(email);
      setNotice("A new 6-digit code has been sent. Check your inbox.");
    } catch (resendError) {
      setError(friendlyAuthError(resendError));
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleResendPasswordResetOtp() {
    setError(""); setNotice("");
    try {
      setLoggingIn(true);
      await requestPasswordResetOtp(email);
      setNotice("If the account exists, a new reset code has been sent.");
    } catch (resetError) { setError(friendlyAuthError(resetError)); }
    finally { setLoggingIn(false); }
  }

  function handleGuest() {
    continueAsGuest();
    navigate("/dashboard", { replace: true });
  }

  return (
    <main className="gradly-login">
      <div className="colour-cloud cloud-peach" aria-hidden="true" />
      <div className="colour-cloud cloud-lilac" aria-hidden="true" />
      <div className="colour-cloud cloud-aqua" aria-hidden="true" />
      <div className="colour-cloud cloud-lemon" aria-hidden="true" />

      <header className="fresh-header">
        <Link to="/" className="fresh-wordmark" aria-label="Gradly home">
          <span className="wordmark-symbol" aria-hidden="true">
            <svg viewBox="0 0 48 48" role="presentation">
              <path d="M8 17.5 24 9l16 8.5-16 8.7L8 17.5Z" fill="#fff" opacity=".98"/>
              <path d="M14 21v9.2c5.7 4.7 14.3 4.7 20 0V21l-10 5.4L14 21Z" fill="#fff" opacity=".92"/>
              <path d="M39.5 19v10" stroke="#FFE58A" strokeWidth="3" strokeLinecap="round"/>
              <circle cx="39.5" cy="32.5" r="3" fill="#FFE58A"/>
              <path d="m30.5 8.5 1.8 3.7 4.1.6-3 2.9.7 4.1-3.6-1.9-3.7 1.9.7-4.1-3-2.9 4.1-.6 1.9-3.7Z" fill="#FFD66F"/>
            </svg>
          </span><span className="wordmark-name">gradly<span className="wordmark-period">.</span></span>
        </Link>
        <div className="fresh-header-note"><span className="online-dot" /> YOUR ACADEMIC WORLD, IN ONE PLACE</div>
        <nav className="fresh-nav" aria-label="Legal links">
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
        </nav>
      </header>

      <section className="fresh-hero" aria-labelledby="fresh-title">
        <div className="hero-sticker sticker-star" aria-hidden="true">✳</div>
        <div className="hero-sticker sticker-smile" aria-hidden="true">☺</div>
        <div className="hero-sticker sticker-spark" aria-hidden="true">✦</div>

        <div className="fresh-intro">
          <h1 id="fresh-title">Big goals.<br /><span className="rainbow-words"><span className="better-word">Better</span> <span className="grades-word">grades.</span></span><br />Less <span className="scribble-word">stress.</span></h1>
          <p className="fresh-rotating-tagline" key={messageIndex} aria-live="polite">{rotatingMessages[messageIndex]}</p>
          <p>Keep your subjects, marks and semester progress together — and make every little win count.</p>
        </div>

        <div className="central-entry" aria-label="Choose how to enter Gradly">
          <div className="entry-topline"><span className="entry-lock">✦</span><span>{mode === "login" ? "WELCOME BACK" : mode === "reset" ? (resetStep === "email" ? "RESET YOUR PASSWORD" : resetStep === "otp" ? "VERIFY YOUR EMAIL" : "CHOOSE A NEW PASSWORD") : signupStep === "email" ? "CREATE YOUR GRADLY ACCOUNT" : signupStep === "otp" ? "VERIFY YOUR EMAIL" : "SET YOUR PASSWORD"}</span><span className="entry-lock">✦</span></div>
          <form className="entry-email-form" onSubmit={handleEmailSubmit}>
            <label className="entry-field-label" htmlFor="gradly-email">Email address</label>
            <input id="gradly-email" className="entry-input" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={(mode === "register" && signupStep !== "email") || (mode === "reset" && resetStep !== "email")} />
            {((mode === "register" && signupStep === "otp") || (mode === "reset" && resetStep === "otp")) && (
              <>
                <p className="entry-step-hint">Enter the 6-digit code sent to <strong>{email}</strong>.</p>
                <label className="entry-field-label" htmlFor="gradly-otp">{mode === "reset" ? "Password reset code" : "Email verification code"}</label>
                <input id="gradly-otp" className="entry-input entry-otp-input" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} required />
                <button className="entry-forgot-button" type="button" onClick={() => { if (mode === "reset") setResetStep("email"); else setSignupStep("email"); setOtp(""); setResetProof(""); setNotice(""); }} disabled={loggingIn}>Change email address</button>
                <button className="entry-forgot-button" type="button" onClick={mode === "reset" ? handleResendPasswordResetOtp : handleResendSignupOtp} disabled={loggingIn}>{mode === "reset" ? "Resend reset code" : "Resend verification code"}</button>
              </>
            )}
            {(mode === "login" || (mode === "register" && signupStep === "password") || (mode === "reset" && resetStep === "password")) && (
              <>
                <label className="entry-field-label" htmlFor="gradly-password">Password</label>
                <div className="entry-password-wrap"><input id="gradly-password" className="entry-input" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="At least 6 characters" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required /><button className="entry-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? "Hide" : "Show"}</button></div>
                {(mode === "register" || mode === "reset") && (
                  <>
                    <label className="entry-field-label" htmlFor="gradly-confirm-password">Confirm password</label>
                    <div className="entry-password-wrap"><input id="gradly-confirm-password" className="entry-input" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Re-enter your password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={6} required /><button className="entry-password-toggle" type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} aria-pressed={showConfirmPassword}>{showConfirmPassword ? "Hide" : "Show"}</button></div>
                  </>
                )}
              </>
            )}
            {mode === "login" && <button className="entry-forgot-button" type="button" onClick={() => { setMode("reset"); setResetStep("email"); setOtp(""); setPassword(""); setConfirmPassword(""); setError(""); setNotice(""); }}>Forgot password?</button>}
            <button className="entry-email-button" type="submit" disabled={loggingIn || (mode === "register" && signupStep === "password" && !otpProof) || (mode === "reset" && resetStep === "password" && !resetProof)}>
              {loggingIn ? "Please wait…" : mode === "login" ? "Login with email" : mode === "reset" ? (resetStep === "email" ? "Send reset code" : resetStep === "otp" ? "Verify code" : "Update password") : signupStep === "email" ? "Send verification code" : signupStep === "otp" ? "Verify email" : "Create account"}
            </button>
          </form>
          {mode === "reset" ? <button className="entry-mode-toggle" type="button" onClick={() => { setMode("login"); setResetStep("email"); setResetProof(""); setOtp(""); setError(""); setNotice(""); }}>Back to login</button> : <button className="entry-mode-toggle" type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setSignupStep("email"); setOtp(""); setOtpProof(""); setError(""); setNotice(""); }}>{mode === "login" ? "New to Gradly? Create an account" : "Already have an account? Log in"}</button>}
          <div className="entry-separator"><span>OR</span></div>
          <button className="entry-google-button" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
            <GoogleGlyph /><span>{loggingIn ? "Connecting…" : "Continue with Google"}</span><b>↗</b>
          </button>
          <button className="entry-guest-button" type="button" onClick={handleGuest}>Continue as guest <span>→</span></button>
          {error && <p className="entry-error" role="alert">{error}</p>}
          {notice && <p className="entry-notice" role="status">{notice}</p>}
          <p className="entry-privacy">Your academic space. Your pace. Your progress.</p>
        </div>

        <div className="floating-scene" aria-label="A preview of Gradly's academic tools">
          <div className="scene-confetti confetti-one" aria-hidden="true">✦</div>
          <div className="scene-confetti confetti-two" aria-hidden="true">✧</div>
          <div className="scene-confetti confetti-three" aria-hidden="true">●</div>
          <article className="scene-tile tile-grades">
            <div className="tile-icon grade-icon">A+</div>
            <div className="tile-copy"><strong>Marks & grades</strong><span>Every result, organised</span></div>
            <div className="grade-ribbon">NICE WORK!</div>
          </article>
          <article className="scene-tile tile-sgpa">
            <div className="sgpa-heading"><span>SEMESTER SGPA</span><span>↗</span></div>
            <div className="sgpa-value">8.6<span>/10</span></div>
            <div className="sgpa-meter"><i /></div>
            <div className="sgpa-foot">Keep that momentum going!</div>
          </article>
          <article className="scene-tile tile-progress">
            <div className="progress-emoji">🚀</div>
            <div className="tile-copy"><strong>Your progress</strong><span>One step at a time</span></div>
            <div className="progress-spark">↗</div>
          </article>
          <div className="scene-platform" aria-hidden="true" />
        </div>

        <div className="fresh-benefits">
          <span><i className="benefit-purple">✦</i> Stay organised</span>
          <span><i className="benefit-coral">♥</i> Celebrate progress</span>
          <span><i className="benefit-teal">↗</i> See the bigger picture</span>
        </div>
      </section>

      <footer className="fresh-footer">
        <span>© 2026 GRADLY</span>
        <span>MADE FOR YOUR NEXT BIG ACADEMIC WIN <b>✦</b></span>
      </footer>
    </main>
  );
}
