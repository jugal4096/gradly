import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";

const rotatingMessages = ["Make your academic journey count.","Every semester is a fresh opportunity.","Small steps today. Big achievements tomorrow.","Track your progress. Celebrate every win."];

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
  const { user, loginWithGoogle, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);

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
      setLoggingIn(true);
      await loginWithGoogle();
      navigate("/academic-setup", { replace: true });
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
          <p className="fresh-rotating-tagline" key={messageIndex} aria-live="polite">{rotatingMessages[messageIndex]}</p><p>Keep your subjects, marks and semester progress together — and make every little win count.</p>
        </div>

        <div className="central-entry" aria-label="Choose how to enter Gradly">
          <div className="entry-topline"><span className="entry-lock">✦</span><span>LET'S GET YOU STARTED</span><span className="entry-lock">✦</span></div>
          <button className="entry-google-button" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
            <GoogleGlyph /><span>{loggingIn ? "Connecting…" : "Continue with Google"}</span><b>↗</b>
          </button>
          <div className="entry-separator"><span>OR</span></div>
          <button className="entry-guest-button" type="button" onClick={handleGuest}>Continue as guest <span>→</span></button>
          {error && <p className="entry-error" role="alert">{error}</p>}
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
