import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";

function GradlyMark({ compact = false }: { compact?: boolean }) {
  return (
    <svg className={compact ? "gradly-mark gradly-mark-small" : "gradly-mark"} viewBox="0 0 48 48" role="img" aria-label="Gradly">
      <rect width="48" height="48" rx="15" fill="currentColor" />
      <path d="M31.7 15.8a12.8 12.8 0 1 0 2.1 16.1h-8.2v-6.1h15v3.1c0 8.3-6.8 15-15.1 15A19.9 19.9 0 1 1 39.7 13l-8 2.8Z" fill="#DDF56A" transform="translate(-2 -2) scale(.96)" />
      <path d="m35.5 5.5 1.7 5.3 5.3 1.7-5.3 1.7-1.7 5.3-1.7-5.3-5.3-1.7 5.3-1.7 1.7-5.3Z" fill="#FF735D" />
    </svg>
  );
}

function GoogleMark() {
  return <svg viewBox="0 0 48 48" aria-hidden="true" className="google-mark">
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.89c-.58 2.96-2.27 5.47-4.78 7.16l7.73 6C44.35 38.01 46.98 31.91 46.98 24.55Z"/>
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.82l-7.73-6c-2.14 1.44-4.88 2.3-8.17 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
    <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.94 23.94 0 0 0 0 21.56l7.98-6.19Z"/>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
  </svg>;
}

export default function LoginPage() {
  const { loginWithGoogle, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  async function handleGoogleLogin() {
    try {
      setError("");
      setLoggingIn(true);
      await loginWithGoogle();
      navigate("/dashboard", { replace: true });
    } catch (loginError) {
      console.error(loginError);
      const message = loginError instanceof Error ? loginError.message : "";
      setError(message.includes("was deleted")
        ? "This account was deleted and cannot be used to sign in. You can continue as a guest or contact Gradly support if this was a mistake."
        : message || "Sign-in could not be completed. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  }

  function handleGuest() {
    continueAsGuest();
    navigate("/dashboard", { replace: true });
  }

  return (
    <main className="gradly-login">
      <header className="login-header">
        <Link to="/" className="brand-lockup" aria-label="Gradly home">
          <GradlyMark compact />
          <span>gradly<span className="brand-dot">.</span></span>
        </Link>
        <div className="header-right"><span className="header-status"><i /> MADE FOR STUDENTS</span><span className="header-index">01 — WELCOME</span></div>
      </header>

      <section className="login-stage" aria-labelledby="login-title">
        <div className="hero-panel">
          <div className="hero-kicker"><span className="kicker-line" /> YOUR ACADEMIC LIFE, UPGRADED</div>
          <h1 id="login-title">GOOD GRADES.<br /><span>GOOD VIBES.</span><br />GREAT YOU.</h1>
          <p className="hero-description">All your marks, semesters and academic progress — finally in one place. Less figuring things out. More moving forward.</p>
          <div className="hero-bottom">
            <div className="hero-pill"><span className="pill-spark">✳</span> YOUR STUDENT ERA STARTS HERE</div>
            <div className="hero-orbit" aria-hidden="true">
              <div className="orbit-ring orbit-ring-one" /><div className="orbit-ring orbit-ring-two" />
              <div className="orbit-core"><GradlyMark /></div>
              <span className="orbit-star orbit-star-one">✳</span><span className="orbit-star orbit-star-two">✦</span>
            </div>
          </div>
          <div className="hero-stamp" aria-hidden="true"><span>STUDY</span><b>SMARTER</b><i>↗</i></div>
        </div>

        <aside className="login-side">
          <div className="side-topline"><span>THE NEXT CHAPTER</span><span>✳</span></div>
          <div className="login-card">
            <div className="card-welcome">HEY THERE <span>✌</span></div>
            <h2>Let's get<br /><em>you in.</em></h2>
            <p className="card-description">Your academic dashboard is one sign-in away.</p>
            <button className="google-login-button" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
              <GoogleMark /><span>{loggingIn ? "Connecting…" : "Continue with Google"}</span><b>↗</b>
            </button>
            <div className="login-divider"><span>OR KEEP IT CASUAL</span></div>
            <button className="guest-login-button" type="button" onClick={handleGuest}>Explore as a guest <span>→</span></button>
            {error && <p className="login-error" role="alert">{error}</p>}
            <div className="card-footnote"><span><i /> QUICK. SIMPLE. STUDENT-FIRST.</span><span>✳</span></div>
          </div>
          <div className="login-side-note">NO COMPLICATED SETUP. JUST GRADLY.</div>
        </aside>
      </section>

      <footer className="login-footer">
        <span>MAKE YOUR SEMESTER MAKE SENSE.</span>
        <div><Link to="/terms">TERMS</Link><Link to="/privacy">PRIVACY</Link></div>
        <span>© GRADLY 2026</span>
      </footer>
    </main>
  );
}
