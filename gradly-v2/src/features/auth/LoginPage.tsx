import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";

function GradlyMark({ compact = false }: { compact?: boolean }) {
  return (
    <svg className={compact ? "gradly-mark gradly-mark-small" : "gradly-mark"} viewBox="0 0 64 64" role="img" aria-label="Gradly">
      <defs><linearGradient id="gradly-g" x1="8" y1="4" x2="57" y2="60" gradientUnits="userSpaceOnUse"><stop stopColor="#7257F5"/><stop offset=".52" stopColor="#27C7C0"/><stop offset="1" stopColor="#FF8C72"/></linearGradient></defs>
      <rect x="3" y="3" width="58" height="58" rx="19" fill="#fff"/>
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
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <div className="ambient ambient-three" aria-hidden="true" />

      <header className="login-header">
        <Link to="/" className="brand-lockup" aria-label="Gradly home">
          <span className="brand-icon"><GradlyMark compact /></span>
          <span>gradly<span className="brand-dot">.</span></span>
        </Link>
        <nav className="header-links" aria-label="Main navigation">
          <a href="#features">Explore</a>
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
        </nav>
      </header>

      <section className="hero-stage" aria-labelledby="login-title">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-spark">✦</span> YOUR ACADEMIC SIDEKICK</div>
          <h1 id="login-title">Make your academic life<br /><span className="headline-gradient">a little more</span> <span className="headline-highlight">✨ sorted.</span></h1>
          <p className="intro-copy">Less spreadsheet chaos. More main-character energy.<br className="desktop-break" /> Your marks, SGPA and semester progress — all in one happy place.</p>
          <div className="hero-pills" id="features">
            <span><b>✦</b> Marks & grades</span>
            <span><b>◉</b> SGPA tracker</span>
            <span><b>↗</b> Progress insights</span>
          </div>
        </div>

        <div className="showcase" aria-label="Gradly academic dashboard preview">
          <div className="orbit orbit-a" aria-hidden="true" />
          <div className="orbit orbit-b" aria-hidden="true" />
          <div className="float-chip chip-left"><span className="chip-emoji">🎯</span><span><b>Stay on track</b><small>Your goals, in view</small></span></div>
          <div className="float-chip chip-right"><span className="chip-emoji">⚡</span><span><b>Progress made</b><small>One semester at a time</small></span></div>
          <div className="dashboard-3d">
            <div className="dash-top"><div className="dash-brand"><span className="dash-logo">g.</span><b>your overview</b></div><span className="dash-dots">•••</span></div>
            <div className="dash-welcome"><div><small>HEY THERE, SCHOLAR 👋</small><h2>Your progress<br />looks good.</h2></div><div className="dash-sun">☀️</div></div>
            <div className="dash-stats">
              <div className="stat-card stat-purple"><small>SEMESTER SGPA</small><strong>8.6<span>/10</span></strong><div className="stat-track"><i /></div></div>
              <div className="stat-card stat-yellow"><small>SUBJECTS</small><strong>06</strong><span className="stat-caption">in your semester</span></div>
            </div>
            <div className="dash-bottom"><div><b>Semester snapshot</b><small>Your journey at a glance</small></div><div className="mini-bars"><i/><i/><i/><i/><i/><i/><i/></div></div>
          </div>
          <div className="showcase-caption"><span /> A smarter way to stay in the loop</div>
        </div>

        <aside className="auth-panel" aria-label="Sign in to Gradly">
          <div className="auth-card-top"><span className="auth-icon"><GradlyMark /></span><span className="secure-tag">✦ YOUR SPACE AWAITS</span></div>
          <h2>Come on in<span>!</span></h2>
          <p className="auth-description">Sign in and pick up where your academic story left off.</p>
          <button className="google-login-button" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
            <GoogleMark /><span>{loggingIn ? "Connecting…" : "Continue with Google"}</span><b>→</b>
          </button>
          {error && <p className="login-error" role="alert">{error}</p>}
          <div className="auth-divider"><span>OR</span></div>
          <button className="guest-login-button" type="button" onClick={handleGuest}>Explore as a guest <span>↗</span></button>
          <p className="auth-footnote">By continuing, you agree to use Gradly responsibly.</p>
        </aside>
      </section>

      <footer className="login-footer">
        <span>© GRADLY 2026 <i>✦</i> MADE FOR THE NEXT SEMESTER YOU.</span>
        <div><Link to="/terms">TERMS</Link><Link to="/privacy">PRIVACY</Link></div>
      </footer>
    </main>
  );
}
