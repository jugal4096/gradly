import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "./LoginPage.css";

function Arrow() {
  return <span aria-hidden="true" className="arrow-glyph">↗</span>;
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
      <header className="editorial-header">
        <Link to="/" className="wordmark" aria-label="Gradly home">gradly<span>®</span></Link>
        <span className="header-edition">THE STUDENT EDITION <i>—</i> 2026/27</span>
        <a className="header-enter" href="#enter">ENTER GRADLY <b>↘</b></a>
      </header>

      <section className="cover-section" aria-labelledby="cover-title">
        <div className="cover-topline"><span>YOUR WORK. YOUR NUMBERS. YOUR NEXT MOVE.</span><span>INDEPENDENT THINKING FOR YOUR ACADEMIC LIFE / 001</span></div>
        <div className="cover-title-wrap">
          <p className="cover-pretitle"><span className="pretitle-dot" /> ACADEMICS, WITHOUT THE STATIC.</p>
          <h1 id="cover-title" className="cover-title">
            MAKE<br />
            <span className="title-outline">YOUR</span><br />
            <span className="title-highlight">MARK.</span>
          </h1>
          <div className="cover-aside">
            <span className="aside-number">01—04</span>
            <p>Not just marks on a page. A clearer view of where you are, what you've done and where you can go next.</p>
            <a href="#inside" className="text-link">TAKE A LOOK <Arrow /></a>
          </div>
          <span className="cover-sticker" aria-hidden="true">MAKE<br />IT<br />COUNT<span>✳</span></span>
        </div>
        <div className="cover-bottomline">
          <span>LESS TAB-SWITCHING. MORE GETTING-THERE.</span>
          <a href="#inside" aria-label="Scroll to explore Gradly">SCROLL TO EXPLORE <span>↓</span></a>
          <span>BUILT FOR THE NEXT SEMESTER.</span>
        </div>
      </section>

      <div className="ticker-band" aria-label="Track, understand, improve, repeat">
        <div className="ticker-track">
          {Array.from({ length: 2 }, (_, index) => (
            <span className="ticker-set" key={index}>
              TRACK YOUR PROGRESS <b>✳</b> KNOW YOUR NUMBERS <b>✳</b> OWN YOUR NEXT MOVE <b>✳</b> REPEAT WITH PURPOSE <b>✳</b>
            </span>
          ))}
        </div>
      </div>

      <section className="manifesto-section" id="inside">
        <div className="section-index"><span>02 / THE IDEA</span><span>KEEP IT CLEAR. KEEP IT MOVING.</span></div>
        <div className="manifesto-copy">
          <p className="manifesto-label">A LITTLE LESS CHAOS, PLEASE.</p>
          <h2>Your academic life has enough <em>plot twists.</em> Your progress shouldn't be one of them.</h2>
          <p className="manifesto-foot">Gradly brings the important bits together, so you can spend less time figuring out the numbers and more time deciding what to do with them.</p>
        </div>
        <div className="manifesto-side-note">GOOD<br />THINGS<br /><span>ADD UP.</span></div>
      </section>

      <section className="services-section" aria-labelledby="services-title">
        <div className="services-heading">
          <span>03 / WHAT'S IN YOUR CORNER</span>
          <h2 id="services-title">THE TOOLKIT.<br /><i>NO FLUFF.</i></h2>
          <p>Four ways to make the academic admin feel a little less like admin.</p>
        </div>
        <div className="service-list">
          <article className="service-row service-one">
            <span className="service-no">01</span>
            <div className="service-name"><h3>Track<br />the grade.</h3><p>SGPA / CGPA</p></div>
            <p className="service-description">Keep semester grades and academic records in one organised place. Know where you stand without doing the spreadsheet shuffle.</p>
            <span className="service-mark">↗</span>
          </article>
          <article className="service-row service-two">
            <span className="service-no">02</span>
            <div className="service-name"><h3>Read<br />the room.</h3><p>PERFORMANCE INSIGHTS</p></div>
            <p className="service-description">Make sense of your results, understand your academic picture and see how the little numbers contribute to the bigger one.</p>
            <span className="service-mark">↗</span>
          </article>
          <article className="service-row service-three">
            <span className="service-no">03</span>
            <div className="service-name"><h3>Keep it<br />together.</h3><p>RESULT MANAGEMENT</p></div>
            <p className="service-description">Bring course and result information together, so the details you need aren't scattered across a dozen places.</p>
            <span className="service-mark">↗</span>
          </article>
          <article className="service-row service-four">
            <span className="service-no">04</span>
            <div className="service-name"><h3>Think<br />ahead.</h3><p>ACADEMIC OVERVIEW</p></div>
            <p className="service-description">Use a clearer view of your academic journey to make more informed decisions about the semesters ahead.</p>
            <span className="service-mark">↗</span>
          </article>
        </div>
      </section>

      <section className="big-quote">
        <span className="quote-index">A NOTE TO YOUR FUTURE SELF / 04</span>
        <p>You don't need to have it all figured out.<br /><em>You just need a better place to start.</em></p>
        <span className="quote-scribble" aria-hidden="true">✳</span>
      </section>

      <section className="entry-section" id="enter">
        <div className="entry-copy">
          <span className="entry-kicker">05 / YOUR TURN</span>
          <h2>OKAY.<br />LET'S <i>GO.</i></h2>
          <p>Sign in, step inside and make your academic progress a little easier to see.</p>
          <div className="entry-footnote">YOUR NEXT CHAPTER ISN'T GOING TO WRITE ITSELF.</div>
        </div>
        <div className="entry-panel">
          <span className="entry-panel-label">WELCOME TO YOUR SPACE</span>
          <div className="entry-brand">gradly<span>®</span></div>
          <p className="entry-panel-copy">A clearer picture starts with one small step.</p>
          <button className="google-entry" type="button" onClick={handleGoogleLogin} disabled={loggingIn}>
            <GoogleMark />
            <span>{loggingIn ? "Connecting…" : "Continue with Google"}</span>
            <b>↗</b>
          </button>
          <button className="guest-entry" type="button" onClick={handleGuest}>Or explore as a guest <span>→</span></button>
          {error && <p className="login-error" role="alert">{error}</p>}
          <div className="entry-privacy">YOUR SPACE. YOUR PACE. YOUR PROGRESS.</div>
        </div>
      </section>

      <footer className="editorial-footer">
        <Link to="/" className="footer-wordmark">gradly<span>®</span></Link>
        <span className="footer-line">MAKE YOUR MARK. THEN MAKE ANOTHER.</span>
        <div className="footer-nav"><Link to="/terms">TERMS</Link><Link to="/privacy">PRIVACY</Link><a href="#enter">BACK TO TOP ↑</a></div>
        <span className="footer-year">© GRADLY 2026</span>
      </footer>
    </main>
  );
}
