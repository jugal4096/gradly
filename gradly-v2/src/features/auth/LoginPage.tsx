import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";

function GradlyMark({ compact = false }: { compact?: boolean }) {
  return (
    <svg className={compact ? "gradly-mark gradly-mark-small" : "gradly-mark"} viewBox="0 0 64 64" role="img" aria-label="Gradly">
      <defs><linearGradient id="gradly-g" x1="8" y1="4" x2="57" y2="60" gradientUnits="userSpaceOnUse"><stop stopColor="#6F63D9"/><stop offset=".55" stopColor="#45B9A8"/><stop offset="1" stopColor="#F18A70"/></linearGradient></defs>
      <rect x="3" y="3" width="58" height="58" rx="17" fill="#F0EEFF"/>
      <path d="M43.8 21.2a18.5 18.5 0 1 0 3.1 22.1H34.7v-8.1h21v4.2A23.8 23.8 0 1 1 49.2 14l-5.4 7.2Z" fill="url(#gradly-g)" transform="translate(-1 -1)"/>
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
        <nav className="header-links" aria-label="Main navigation">
          <a href="#features">Features</a>
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
        </nav>
      </header>

      <section className="login-layout" aria-labelledby="login-title">
        <div className="intro-panel">
          <div className="eyebrow"><span /> ACADEMIC MANAGEMENT, MADE SIMPLE</div>
          <h1 id="login-title">Your academic life, <span>all in one place.</span></h1>
          <p className="intro-copy">Gradly helps you stay on top of every semester. Keep your subjects organised, track marks, calculate your SGPA and see how far you’ve come.</p>

          <div className="feature-list" id="features">
            <div className="feature-row"><span className="feature-icon marks-icon">01</span><div><h2>Marks &amp; grades</h2><p>Keep your academic results organised and easy to review.</p></div></div>
            <div className="feature-row"><span className="feature-icon sgpa-icon">02</span><div><h2>SGPA tracking</h2><p>Understand your semester performance as you enter your grades.</p></div></div>
            <div className="feature-row"><span className="feature-icon insights-icon">03</span><div><h2>Academic overview</h2><p>See your subjects, semesters and progress in one dashboard.</p></div></div>
          </div>

          <div className="preview-card" aria-label="Illustrative academic dashboard preview">
            <div className="preview-top"><span>ACADEMIC OVERVIEW</span><span className="preview-period">MY PROGRESS</span></div>
            <div className="preview-main"><div><small>SEMESTER PERFORMANCE</small><strong>On track<span>.</span></strong><p>One clear view of your academic journey.</p></div><div className="progress-ring"><span>SGPA</span><b>—</b></div></div>
            <div className="preview-bars"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>
          </div>
          <p className="intro-note">A clearer picture of your progress starts here.</p>
        </div>

        <aside className="auth-panel" aria-label="Sign in to Gradly">
          <div className="auth-panel-inner">
            <div className="auth-mark"><GradlyMark /></div>
            <p className="auth-eyebrow">WELCOME TO GRADLY</p>
            <h2>Welcome back</h2>
            <p className="auth-description">Sign in to access your personal academic dashboard.</p>
            <button className="google-login-button" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
              <GoogleMark /><span>{loggingIn ? "Connecting…" : "Continue with Google"}</span>
            </button>
            {error && <p className="login-error" role="alert">{error}</p>}
            <div className="auth-divider"><span>OR</span></div>
            <button className="guest-login-button" type="button" onClick={handleGuest}>Continue as guest <span>→</span></button>
            <p className="auth-footnote">By continuing, you agree to use Gradly responsibly.</p>
          </div>
          <div className="auth-support">Simple tools. Better academic clarity.</div>
        </aside>
      </section>

      <footer className="login-footer">
        <span>© GRADLY 2026</span>
        <span>BUILT TO MAKE STUDENT LIFE A LITTLE SIMPLER.</span>
        <div><Link to="/terms">TERMS</Link><Link to="/privacy">PRIVACY</Link></div>
      </footer>
    </main>
  );
}
