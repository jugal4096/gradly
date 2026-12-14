import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";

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

  return <main className="gradly-login">
    <header className="login-header">
      <Link to="/" className="login-wordmark" aria-label="Gradly home">gradly<span>®</span></Link>
      <span className="login-header-note"><i/> YOUR ACADEMIC SIDEKICK</span>
    </header>

    <section className="login-stage" aria-labelledby="login-title">
      <div className="login-intro">
        <div className="intro-tag"><span>HEY, STUDENT!</span><b>✳</b></div>
        <h1 id="login-title">Your academics.<br/><em>All in one</em><br/>place.</h1>
        <p className="login-description">Keep track of your marks, understand your grades and stay on top of your academic progress — without the spreadsheet chaos.</p>
        <div className="quick-features" aria-label="What you can do with Gradly">
          <div className="quick-feature"><span className="feature-icon feature-blue">↗</span><span><b>Track grades</b><small>SGPA &amp; CGPA at a glance</small></span></div>
          <div className="quick-feature"><span className="feature-icon feature-red">✳</span><span><b>Understand progress</b><small>See how your semesters add up</small></span></div>
          <div className="quick-feature"><span className="feature-icon feature-lime">✓</span><span><b>Stay organised</b><small>Your academic details in one place</small></span></div>
        </div>
      </div>

      <div className="login-card-wrap">
        <div className="login-card-spark" aria-hidden="true">✳</div>
        <div className="login-card">
          <div className="card-topline"><span>WELCOME TO GRADLY</span><span>01 / 01</span></div>
          <div className="card-logo">Let's get<br/><i>started.</i></div>
          <p className="card-description">Sign in to open your academic space.</p>
          <button className="google-login-button" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
            <GoogleMark/><span>{loggingIn ? "Connecting…" : "Continue with Google"}</span><b>→</b>
          </button>
          <div className="login-divider"><span>OR</span></div>
          <button className="guest-login-button" type="button" onClick={handleGuest}>Explore as a guest <span>↗</span></button>
          {error && <p className="login-error" role="alert">{error}</p>}
          <p className="login-assurance">Simple, focused and made for students.</p>
        </div>
        <div className="login-card-caption"><span>LESS CHAOS.</span><span>MORE CLARITY. ✳</span></div>
      </div>
    </section>

    <footer className="login-footer">
      <span>MADE TO MAKE STUDENT LIFE A LITTLE EASIER.</span>
      <div><Link to="/terms">TERMS</Link><Link to="/privacy">PRIVACY</Link></div>
      <span>© GRADLY 2026</span>
    </footer>
  </main>;
}
