import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";

function GradlyMark() {
  return (
    <svg className="gradly-mark" viewBox="0 0 40 40" role="img" aria-label="Gradly">
      <defs>
        <linearGradient id="gradly-mark-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b6a6ff" />
          <stop offset="100%" stopColor="#67e8d2" />
        </linearGradient>
      </defs>
      <path d="M32.1 12.2A15.5 15.5 0 1 0 35.4 22H20.2v-5.3h20v7.1A20.2 20.2 0 1 1 35.4 9.8" />
      <circle cx="29.5" cy="29.5" r="3.1" />
    </svg>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="google-mark">
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.89c-.58 2.96-2.27 5.47-4.78 7.16l7.73 6C44.35 38.01 46.98 31.91 46.98 24.55Z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.82l-7.73-6c-2.14 1.44-4.88 2.3-8.17 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.94 23.94 0 0 0 0 21.56l7.98-6.19Z" />
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
    </svg>
  );
}

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M10 4l6 6-6 6" /></svg>;
}

function FeatureIcon({ type }: { type: "grades" | "insights" | "results" | "planning" }) {
  const icons = {
    grades: <><path d="M4 18.5V5.5" /><path d="M4 18.5h16" /><path d="m7 14 3-3 2.5 2 5-6" /><path d="M14.5 7H18v3.5" /></>,
    insights: <><path d="M12 3v3" /><path d="M12 18v3" /><path d="m4.2 4.2 2.1 2.1" /><path d="m17.7 17.7 2.1 2.1" /><path d="M3 12h3" /><path d="M18 12h3" /><path d="m4.2 19.8 2.1-2.1" /><path d="m17.7 6.3 2.1-2.1" /><circle cx="12" cy="12" r="4.2" /></>,
    results: <><path d="M7 3.5h7l4 4v13H7z" /><path d="M14 3.5v4h4" /><path d="m9.5 14 2 2 4-4" /></>,
    planning: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" /><path d="m8 14 2 2 5-4" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="feature-icon">{icons[type]}</svg>;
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
    <main className="gradly-landing">
      <div className="landing-noise" aria-hidden="true" />
      <div className="landing-glow landing-glow-one" aria-hidden="true" />
      <div className="landing-glow landing-glow-two" aria-hidden="true" />

      <header className="landing-header">
        <Link to="/" className="landing-brand" aria-label="Gradly home">
          <GradlyMark />
          <span>gradly<span className="brand-period">.</span></span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <a href="#features">Explore</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <a className="header-cta" href="#sign-in">Get started <ArrowIcon /></a>
      </header>

      <section className="landing-hero">
        <div className="hero-content">
          <div className="hero-eyebrow"><span className="eyebrow-sparkle">✳</span> YOUR ACADEMIC ERA STARTS HERE</div>
          <h1>Make every<br />semester <span className="gradient-word">count.</span></h1>
          <p className="hero-description">
            Your academics have a story. Gradly helps you read the numbers,
            spot your next move, and turn progress into momentum.
          </p>
          <div className="hero-actions" id="sign-in">
            <button className="google-signin" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
              <GoogleMark />
              <span>{loggingIn ? "Connecting…" : "Continue with Google"}</span>
              {!loggingIn && <ArrowIcon />}
            </button>
            <button className="guest-signin" type="button" onClick={handleGuest}>
              Explore as guest <span aria-hidden="true">↗</span>
            </button>
          </div>
          {error && <p className="login-error" role="alert">{error}</p>}
          <div className="hero-assurance">
            <span className="assurance-check">✓</span>
            <span>One space for your academic journey</span>
            <i />
            <span>No setup fee</span>
          </div>
        </div>

        <div className="hero-art" aria-label="Sample preview of the Gradly academic dashboard">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-spark spark-one">✳</div>
          <div className="art-spark spark-two">✦</div>
          <div className="dashboard-preview">
            <div className="preview-topline">
              <div className="preview-brand"><span className="preview-mark">g.</span><span>your overview</span></div>
              <span className="preview-tag">SAMPLE PREVIEW</span>
            </div>
            <div className="preview-heading">
              <div><span className="preview-overline">ACADEMIC SNAPSHOT</span><h2>Your progress,<br />at a glance.</h2></div>
              <span className="preview-avatar">✦</span>
            </div>
            <div className="preview-stat-grid">
              <div className="preview-stat primary-stat"><span>SEMESTER SGPA</span><strong>8.42</strong><small><b>↗</b> A snapshot of progress</small></div>
              <div className="preview-stat"><span>COURSES</span><strong>06</strong><small>In this semester</small></div>
            </div>
            <div className="preview-chart-card">
              <div className="chart-heading"><span>Performance trend</span><span className="chart-period">OVERVIEW</span></div>
              <div className="chart-area">
                <div className="chart-grid-lines"><i /><i /><i /></div>
                <svg viewBox="0 0 360 112" preserveAspectRatio="none" role="img" aria-label="Illustrative upward performance trend">
                  <defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#9d8cff" stopOpacity=".32" /><stop offset="100%" stopColor="#9d8cff" stopOpacity="0" /></linearGradient></defs>
                  <path d="M0 89 C28 82 36 68 66 73 S103 84 132 58 S178 66 202 45 S244 52 268 29 S322 36 360 10 V112 H0Z" fill="url(#chart-fill)" />
                  <path d="M0 89 C28 82 36 68 66 73 S103 84 132 58 S178 66 202 45 S244 52 268 29 S322 36 360 10" fill="none" stroke="#aa9aff" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="268" cy="29" r="4.5" fill="#d8d0ff" stroke="#8f7cff" strokeWidth="2" />
                </svg>
              </div>
              <div className="chart-labels"><span>SEM 1</span><span>SEM 2</span><span>SEM 3</span><span>SEM 4</span></div>
            </div>
            <div className="preview-bottom"><span><i /> Your journey, organised</span><span>gradly.app</span></div>
          </div>
          <div className="floating-note note-top"><span className="note-icon">✧</span><span><b>Know your numbers</b><small>Clarity starts here</small></span></div>
          <div className="floating-note note-bottom"><span className="note-icon note-icon-mint">↗</span><span><b>Keep moving forward</b><small>Progress, made visible</small></span></div>
        </div>
        <a href="#features" className="scroll-cue"><span className="scroll-line" /> SCROLL TO EXPLORE</a>
      </section>

      <section className="landing-marquee" aria-label="Gradly journey">
        <div className="marquee-track"><span>EXPLORE</span><b>✳</b><span>UNDERSTAND</span><b>✳</b><span>TRACK</span><b>✳</b><span>IMPROVE</span><b>✳</b><span>ACHIEVE</span><b>✳</b><span>EXPLORE</span><b>✳</b><span>UNDERSTAND</span><b>✳</b><span>TRACK</span><b>✳</b><span>IMPROVE</span><b>✳</b><span>ACHIEVE</span><b>✳</b></div>
      </section>

      <section className="landing-section features-section" id="features">
        <div className="section-heading">
          <div><span className="section-kicker">THE GRADLY TOOLKIT / 01</span><h2>Less guesswork.<br /><span>More growth.</span></h2></div>
          <p>Everything you need to make sense of your academic journey, thoughtfully brought together in one place.</p>
        </div>
        <div className="feature-grid">
          <article className="feature-card feature-card-violet">
            <div className="feature-card-top"><span className="feature-icon-wrap"><FeatureIcon type="grades" /></span><span className="feature-index">01 / TRACK</span></div>
            <h3>Know where<br />you stand.</h3>
            <p>Keep your semester grades and academic records organised, with a clearer view of your progress.</p>
            <span className="feature-arrow">↗</span>
          </article>
          <article className="feature-card feature-card-mint">
            <div className="feature-card-top"><span className="feature-icon-wrap"><FeatureIcon type="insights" /></span><span className="feature-index">02 / UNDERSTAND</span></div>
            <h3>Turn marks<br />into meaning.</h3>
            <p>Explore SGPA and CGPA calculations and understand how each result shapes your bigger picture.</p>
            <span className="feature-arrow">↗</span>
          </article>
          <article className="feature-card feature-card-peach">
            <div className="feature-card-top"><span className="feature-icon-wrap"><FeatureIcon type="results" /></span><span className="feature-index">03 / ORGANISE</span></div>
            <h3>Your results.<br />One home.</h3>
            <p>Bring your academic result information together and spend less time searching through scattered records.</p>
            <span className="feature-arrow">↗</span>
          </article>
          <article className="feature-card feature-card-blue">
            <div className="feature-card-top"><span className="feature-icon-wrap"><FeatureIcon type="planning" /></span><span className="feature-index">04 / PLAN</span></div>
            <h3>Think beyond<br />this semester.</h3>
            <p>Use your academic picture to make more informed decisions about the semesters ahead.</p>
            <span className="feature-arrow">↗</span>
          </article>
        </div>
      </section>

      <section className="journey-section" id="how-it-works">
        <div className="journey-inner">
          <div className="journey-copy">
            <span className="section-kicker">A BETTER WAY TO MOVE FORWARD / 02</span>
            <h2>Small steps.<br /><span>Big-picture clarity.</span></h2>
            <p>Getting started is simple. Bring your academic journey into focus, then keep building from there.</p>
            <a href="#sign-in" className="journey-cta">Start your journey <ArrowIcon /></a>
          </div>
          <div className="journey-list">
            <article><span className="journey-number">01</span><div><h3>Step into Gradly</h3><p>Sign in with Google or explore the platform as a guest.</p></div><span className="journey-symbol">↗</span></article>
            <article><span className="journey-number">02</span><div><h3>Set your academic context</h3><p>Choose your institution and add the details that shape your workspace.</p></div><span className="journey-symbol">✳</span></article>
            <article><span className="journey-number">03</span><div><h3>Make progress visible</h3><p>Explore your dashboard, track results and understand your academic picture.</p></div><span className="journey-symbol">✦</span></article>
          </div>
        </div>
      </section>

      <section className="final-cta">
        <div className="final-cta-glow" aria-hidden="true" />
        <span className="section-kicker">YOUR NEXT CHAPTER STARTS NOW</span>
        <h2>Make your next<br /><span>move count.</span></h2>
        <p>Your academic journey deserves more than scattered spreadsheets.</p>
        <a href="#sign-in" className="final-cta-button">Discover Gradly <ArrowIcon /></a>
      </section>

      <footer className="landing-footer">
        <Link to="/" className="landing-brand footer-brand"><GradlyMark /><span>gradly<span className="brand-period">.</span></span></Link>
        <span className="footer-note">A little more clarity. A lot more possibility.</span>
        <div className="footer-links"><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link><a href="#sign-in">Get started ↑</a></div>
      </footer>
    </main>
  );
}
