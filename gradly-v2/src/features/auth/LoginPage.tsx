import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";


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
        <nav className="fresh-nav" aria-label="Legal links">
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
        </nav>
      </header>

      <section className="fresh-hero" aria-labelledby="fresh-title">
        <div className="fresh-intro">
          <h1 id="fresh-title"><span className="rainbow-words"><span className="better-word">Better</span> <span className="grades-word">grades.</span></span><br /><span className="scribble-word">Less stress.</span></h1>
        </div>

        <div className="central-entry" aria-label="Choose how to enter Gradly">
          <button className="entry-google-button" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
            <GoogleGlyph /><span>{loggingIn ? "Connecting…" : "Continue with Google"}</span><b>↗</b>
          </button>
          <div className="entry-separator"><span>OR</span></div>
          <button className="entry-guest-button" type="button" onClick={handleGuest}>Continue as guest <span>→</span></button>
          {error && <p className="entry-error" role="alert">{error}</p>}
        </div>

      </section>

      <footer className="fresh-footer">
        <span>© 2026 GRADLY</span>
      </footer>
    </main>
  );
}
