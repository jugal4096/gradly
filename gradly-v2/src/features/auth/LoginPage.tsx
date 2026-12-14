import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";

function GradlyMark({ compact = false }: { compact?: boolean }) {
  return (
    <svg className={compact ? "gradly-mark gradly-mark-small" : "gradly-mark"} viewBox="0 0 64 64" role="img" aria-label="Gradly">
      <defs>
        <linearGradient id="gradly-g" x1="8" y1="4" x2="57" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF9B72"/><stop offset=".52" stopColor="#8B78F6"/><stop offset="1" stopColor="#54CDBD"/>
        </linearGradient>
      </defs>
      <path d="M32 3 56 17v30L32 61 8 47V17L32 3Z" fill="#fff" stroke="#e9e5f7" strokeWidth="2"/>
      <path d="M43.8 21.2a18.5 18.5 0 1 0 3.1 22.1H34.7v-8.1h21v4.2A23.8 23.8 0 1 1 49.2 14l-5.4 7.2Z" fill="url(#gradly-g)" transform="translate(-1 -1)"/>
      <path d="m47 7 2.8 7.2 7.2 2.8-7.2 2.8L47 27l-2.8-7.2L37 17l7.2-2.8L47 7Z" fill="#FF9B72"/>
      <circle cx="16" cy="47" r="3" fill="#54CDBD"/>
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
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <header className="login-header">
        <Link to="/" className="brand-lockup" aria-label="Gradly home">
          <GradlyMark compact />
          <span>gradly<span className="brand-dot">.</span></span>
        </Link>
        <div className="header-status"><i /> YOUR ACADEMIC POWER-UP</div>
      </header>

      <section className="login-stage" aria-labelledby="login-title">
        <div className="center-content">
          <div className="hero-kicker"><span>✦</span> THE STUDENT PROGRESS PLATFORM <span>✦</span></div>
          <div className="logo-emblem" aria-hidden="true">
            <div className="emblem-orbit" />
            <div className="emblem-core"><GradlyMark /></div>
            <span className="emblem-spark">✦</span>
          </div>
          <div className="hero-wordmark">GRADLY<span>.</span></div>
          <h1 id="login-title">MAKE EVERY SEMESTER <span>YOUR BEST ONE.</span></h1>
          <p className="rotating-tagline">Your grades. Your game plan. Your next big win.</p>
          <p className="hero-description">Track marks, calculate SGPA, organise subjects and understand your academic progress — all from one simple dashboard.</p>

          <div className="feature-chips" aria-label="Gradly features">
            <span><i>✦</i> MARKS & GRADES</span>
            <span><i>◈</i> SGPA TRACKER</span>
            <span><i>⌁</i> ACADEMIC INSIGHTS</span>
          </div>

          <div className="login-card">
            <div className="card-heading"><span className="card-level">YOUR SPACE <b>● READY</b></span><span className="card-spark">✳</span></div>
            <h2>Let’s get <em>started.</em></h2>
            <p className="card-description">Sign in to open your personal academic dashboard.</p>
            <button className="google-login-button" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
              <GoogleMark /><span>{loggingIn ? "Connecting…" : "Continue with Google"}</span><b>↗</b>
            </button>
            <div className="login-divider"><span>OR</span></div>
            <button className="guest-login-button" type="button" onClick={handleGuest}>Explore as a guest <span>→</span></button>
            {error && <p className="login-error" role="alert">{error}</p>}
            <div className="card-footnote"><span><i /> FREE TO EXPLORE</span><span>MADE FOR STUDENT LIFE</span></div>
          </div>
          <div className="trust-line"><span>✧</span> LESS GUESSWORK. MORE PROGRESS. <span>✧</span></div>
        </div>
      </section>

      <footer className="login-footer">
        <span>YOUR JOURNEY. YOUR PACE. YOUR GRADLY.</span>
        <div><Link to="/terms">TERMS</Link><Link to="/privacy">PRIVACY</Link></div>
        <span>© GRADLY 2026</span>
      </footer>
    </main>
  );
}
