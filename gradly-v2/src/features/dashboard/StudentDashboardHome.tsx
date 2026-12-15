import "./StudentDashboardHome.css";

type HomeResult = { id: string; semester: number; sgpa: number; credits: number; savedAt: string };
type HomeProfile = { institutionName: string; programName: string; branchName: string; semester: string; scheme: string };

type Props = {
  firstName: string;
  isGuest: boolean;
  results: HomeResult[];
  profile: HomeProfile;
  cgpaValue: number;
  cgpaCredits: number;
  totalProgrammeSemesters: number;
  homeCreditCaption: string;
  cgpaStanding: string;
  guestId: string;
  onNavigate: (section: string) => void;
  onGrievance: () => void;
  onLogin: () => void;
};

function BrandMark() {
  return <span className="nd-brand-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M8 17.5 24 9l16 8.5-16 8.7L8 17.5Z" fill="#fff"/><path d="M14 21v9.2c5.7 4.7 14.3 4.7 20 0V21l-10 5.4L14 21Z" fill="#fff" opacity=".92"/><path d="M39.5 19v10" stroke="#FFE58A" strokeWidth="3" strokeLinecap="round"/><circle cx="39.5" cy="32.5" r="3" fill="#FFE58A"/><path d="m30.5 8.5 1.8 3.7 4.1.6-3 2.9.7 4.1-3.6-1.9-3.7 1.9.7-4.1-3-2.9 4.1-.6 1.9-3.7Z" fill="#FFD66F"/></svg></span>;
}

function Arrow() { return <span className="nd-arrow" aria-hidden="true">↗</span>; }

export default function StudentDashboardHome(props: Props) {
  const { firstName, isGuest, results, profile, cgpaValue, cgpaCredits, totalProgrammeSemesters, homeCreditCaption, cgpaStanding, guestId, onNavigate, onGrievance, onLogin } = props;
  const latest = results.length ? results[results.length - 1] : null;
  const progress = Math.min(100, results.length / Math.max(1, totalProgrammeSemesters) * 100);
  const points = results.reduce((sum, row) => sum + row.sgpa * row.credits, 0);
  const bars = [...results].sort((a, b) => a.semester - b.semester).slice(-8);
  const toolCards = [
    { id: "cgpa", icon: "◈", tint: "blue", label: "PERFORMANCE", title: "CGPA intelligence", copy: "See how every semester contributes to your overall score." },
    { id: "tracker", icon: "↗", tint: "mint", label: "YOUR JOURNEY", title: "Progress tracker", copy: "Turn your academic history into a clear growth story." },
    { id: "cgpaWhatIf", icon: "⌁", tint: "orange", label: "SIMULATE", title: "CGPA what-if", copy: "Explore future outcomes before you make your next move." },
    { id: "sgpaPlanner", icon: "✳", tint: "pink", label: "PLAN AHEAD", title: "SGPA planner", copy: "Build a grade combination around your target score." },
    { id: "assistant", icon: "✦", tint: "violet", label: "STUDY BUDDY", title: "Gradly AI", copy: "Get a hand with concepts, questions and study plans." },
    { id: "credits", icon: "▤", tint: "yellow", label: "DEGREE MAP", title: "Credit analyser", copy: "Understand your earned credits and degree requirements." },
  ];

  return <div className="nd-home">
    <div className="nd-masthead">
      <div className="nd-mast-brand"><BrandMark/><span>gradly<span>.</span></span><small>STUDENT SPACE</small></div>
      <div className="nd-mast-meta"><span className="nd-live-pulse"/>{isGuest ? "GUEST SESSION" : "YOUR ACADEMIC SPACE"}<i/> <span>{isGuest ? "LOCAL WORKSPACE" : "PERSONAL DASHBOARD"}</span></div>
    </div>

    <section className={"nd-hero " + (isGuest ? "nd-hero-guest" : "")}>
      <div className="nd-hero-copy">
        <span className="nd-eyebrow"><i/> {isGuest ? "YOUR GRADLY PREVIEW" : "THE NEXT CHAPTER STARTS NOW"}</span>
        <h1>{isGuest ? <>A little progress.<br/><em>A lot of possibility.</em></> : <>Hey {firstName}.<br/><em>Make your next move.</em></>}</h1>
        <p>{isGuest ? "Try the academic tools, find your rhythm and see what your progress could look like. Your calculations stay on this device." : "Your academic life, with a little more clarity and a lot more momentum. Track the wins, plan the next ones."}</p>
        <div className="nd-hero-actions">
          <button className="nd-btn-primary" onClick={() => onNavigate("sgpa")}>{isGuest ? "Try SGPA calculator" : "Enter semester grades"} <Arrow/></button>
          {!isGuest && <button className="nd-btn-ghost" onClick={() => onNavigate("tracker")}>Explore progress <span>→</span></button>}
          {isGuest && <button className="nd-btn-ghost" onClick={onLogin}>Unlock Gradly <span>→</span></button>}
        </div>
        <div className="nd-hero-foot"><span>{isGuest ? "GUEST ID" : "YOUR INSTITUTION"}</span><b>{isGuest ? "@" + (guestId || "GUEST") : profile.institutionName || "Academic workspace"}</b><i/ ><span>{isGuest ? "DEVICE-SAVED" : profile.branchName || "STUDENT"}</span></div>
      </div>
      <div className="nd-stage" aria-hidden="true">
        <div className="nd-stage-halo nd-halo-one"/><div className="nd-stage-halo nd-halo-two"/>
        <div className="nd-orbit nd-orbit-a"/><div className="nd-orbit nd-orbit-b"/>
        <div className="nd-stage-platform"/>
        <div className="nd-cube"><div className="nd-cube-face nd-cube-front">G<span>✦</span></div><div className="nd-cube-face nd-cube-side"/><div className="nd-cube-face nd-cube-top"/></div>
        <div className="nd-float-card nd-float-grade"><small>GRADE POINT</small><strong>A<span>+</span></strong><i>EXCELLENT WORK</i></div>
        <div className="nd-float-card nd-float-score"><small>{isGuest ? "CALCULATOR" : "LATEST SGPA"}</small><strong>{latest ? latest.sgpa.toFixed(2) : "10.00"}</strong><i>{latest ? "SEMESTER " + latest.semester : "YOUR NEXT WIN"}</i></div>
        <span className="nd-spark nd-spark-a">✳</span><span className="nd-spark nd-spark-b">✦</span><span className="nd-spark nd-spark-c">✧</span>
      </div>
      <div className="nd-hero-index"><b>01</b><span>YOUR SPACE TO LEVEL UP</span><i/></div>
    </section>

    {isGuest ? <section className="nd-guest-layout">
      <div className="nd-section-heading"><div><span className="nd-kicker">START EXPLORING</span><h2>Your first two power tools</h2><p>Simple, useful and ready when you are.</p></div><span className="nd-count-pill">02 / FREE TO USE</span></div>
      <div className="nd-guest-tools">
        <button className="nd-guest-tool nd-guest-tool-blue" onClick={() => onNavigate("sgpa")}><span className="nd-tool-symbol">∑</span><small>SEMESTER PERFORMANCE</small><strong>SGPA calculator</strong><p>Calculate a semester score with your subjects, grades and credits.</p><b>Open calculator <Arrow/></b></button>
        <button className="nd-guest-tool nd-guest-tool-orange" onClick={() => onNavigate("cgpa")}><span className="nd-tool-symbol">◈</span><small>CUMULATIVE PERFORMANCE</small><strong>CGPA calculator</strong><p>Combine semester results with a credit-weighted calculation.</p><b>Open calculator <Arrow/></b></button>
      </div>
      <div className="nd-guest-banner"><div><span className="nd-kicker">THERE'S MORE TO GRADLY</span><h2>Make your progress count.</h2><p>Sign in to keep your academic record, unlock every planner and explore your full student toolkit.</p></div><button className="nd-btn-dark" onClick={onLogin}>Unlock my workspace <Arrow/></button><div className="nd-banner-orb">✦</div></div>
    </section> : <>
      <section className="nd-metrics-section">
        <div className="nd-section-heading"><div><span className="nd-kicker">THE BIG PICTURE</span><h2>Your academic snapshot</h2></div><button className="nd-inline-link" onClick={() => onNavigate("cgpa")}>Full academic record <Arrow/></button></div>
        <div className="nd-metrics">
          <button className="nd-metric nd-metric-cgpa" onClick={() => onNavigate("cgpa")}><span className="nd-metric-top"><i>◈</i> CURRENT CGPA</span><strong>{results.length ? cgpaValue.toFixed(3) : "—"}<small>/10</small></strong><p>{results.length ? cgpaStanding : "Your score appears after your first saved result."}</p><b>Explore CGPA <Arrow/></b></button>
          <button className="nd-metric nd-metric-sgpa" onClick={() => onNavigate("sgpa")}><span className="nd-metric-top"><i>∑</i> LATEST SGPA</span><strong>{latest ? latest.sgpa.toFixed(3) : "—"}<small>/10</small></strong><p>{latest ? "Semester " + latest.semester + " · " + latest.credits + " credits" : "Your latest semester score will live here."}</p><b>Open SGPA <Arrow/></b></button>
          <button className="nd-metric nd-metric-credits" onClick={() => onNavigate("credits")}><span className="nd-metric-top"><i>▤</i> CREDITS EARNED</span><strong>{cgpaCredits}<small> cr</small></strong><p>{homeCreditCaption}</p><b>Explore credits <Arrow/></b></button>
          <button className="nd-metric nd-metric-progress" onClick={() => onNavigate("tracker")}><span className="nd-metric-top"><i>↗</i> DEGREE PROGRESS</span><strong>{results.length}<small>/{totalProgrammeSemesters}</small></strong><div className="nd-progress-track"><i style={{width: progress + "%"}}/></div><p>{Math.round(progress)}% of semester milestones recorded</p><b>View progress <Arrow/></b></button>
        </div>
      </section>

      <section className="nd-momentum">
        <div className="nd-momentum-copy"><span className="nd-kicker">YOUR MOMENTUM</span><h2>{results.length ? "Look how far you've come." : "Your story starts with one result."}</h2><p>{results.length ? points.toFixed(1) + " weighted grade points across " + results.length + " saved semester" + (results.length === 1 ? "" : "s") + ". Keep the streak moving." : "Add your first semester result and Gradly will start mapping your academic journey."}</p><button onClick={() => onNavigate(results.length ? "tracker" : "sgpa")}>{results.length ? "See my timeline" : "Create first result"} <Arrow/></button></div>
        <div className="nd-chart" aria-label="Saved semester SGPA overview">
          <div className="nd-chart-head"><span>SEMESTER MOMENTUM</span><b>{results.length ? results.length + " RECORDED" : "AWAITING FIRST RESULT"}</b></div>
          <div className="nd-chart-bars">{(bars.length ? bars : [{id:"empty",semester:1,sgpa:0,credits:0,savedAt:""}]).map((row, index) => <div className="nd-chart-column" key={row.id}><span>{row.sgpa ? row.sgpa.toFixed(2) : "—"}</span><i style={{height: (row.sgpa ? Math.max(7,row.sgpa*10) : 5) + "%"}}/><small>S{row.semester}</small></div>)}</div>
          <div className="nd-chart-scale"><span>0.0</span><span>10.0</span></div>
        </div>
      </section>

      <section className="nd-focus-section">
        <div className="nd-section-heading"><div><span className="nd-kicker">MAKE YOUR NEXT MOVE</span><h2>Tools for your next big win</h2><p>Choose a direction. Gradly will help you map the way.</p></div><span className="nd-count-pill">BUILT AROUND YOU</span></div>
        <div className="nd-focus-grid">
          <button className="nd-focus-main" onClick={() => onNavigate("sgpa")}><span className="nd-focus-label">01 / BUILD</span><span className="nd-focus-icon">∑</span><strong>Build your SGPA</strong><p>Enter grades, review credits and calculate your semester result.</p><b>Start grade entry <Arrow/></b></button>
          <button className="nd-focus-card nd-focus-whatif" onClick={() => onNavigate("sgpaWhatIf")}><span className="nd-focus-label">02 / EXPERIMENT</span><span className="nd-focus-icon">⌁</span><strong>Try a what-if</strong><p>Test different grade combinations before results arrive.</p><b>Explore scenarios <Arrow/></b></button>
          <button className="nd-focus-card nd-focus-plan" onClick={() => onNavigate("planner")}><span className="nd-focus-label">03 / PLAN</span><span className="nd-focus-icon">✳</span><strong>Plan your CGPA</strong><p>Set a target and compare possible paths to reach it.</p><b>Set a goal <Arrow/></b></button>
        </div>
      </section>

      <section className="nd-toolkit">
        <div className="nd-section-heading"><div><span className="nd-kicker">THE GRADLY TOOLKIT</span><h2>More ways to move forward</h2></div><span className="nd-count-pill">06 TOOLS</span></div>
        <div className="nd-tool-grid">{toolCards.map(tool => <button key={tool.id} className={"nd-tool nd-tool-" + tool.tint} onClick={() => onNavigate(tool.id)}><span className="nd-tool-icon">{tool.icon}</span><small>{tool.label}</small><strong>{tool.title}</strong><p>{tool.copy}</p><Arrow/></button>)}</div>
      </section>

      <section className="nd-bottom-grid">
        <div className="nd-history">
          <div className="nd-section-heading"><div><span className="nd-kicker">RECENT ACTIVITY</span><h2>Your semester story</h2></div><button className="nd-inline-link" onClick={() => onNavigate("tracker")}>View all <Arrow/></button></div>
          {results.length ? <div className="nd-history-list">{[...results].slice(-4).reverse().map(row => <div className="nd-history-row" key={row.id}><span className="nd-history-sem">S{String(row.semester).padStart(2,"0")}</span><div><strong>Semester {row.semester}</strong><small>{row.credits} registered credits · Saved result</small></div><b>{row.sgpa.toFixed(3)}<small>SGPA</small></b><Arrow/></div>)}</div> : <div className="nd-empty-history"><span>✦</span><div><strong>Your first milestone is waiting.</strong><p>Save a semester result to start your academic timeline.</p></div><button onClick={() => onNavigate("sgpa")}>Add first result <Arrow/></button></div>}
        </div>
        <aside className="nd-profile-card"><span className="nd-profile-emblem">◎</span><span className="nd-kicker">ACADEMIC IDENTITY</span><h3>Your details.<br/>Your direction.</h3><p>Gradly uses your academic profile to surface the right curriculum and credit requirements.</p><div><small>INSTITUTION</small><strong>{profile.institutionName || "Not set"}</strong></div><div><small>PROGRAMME / BRANCH</small><strong>{profile.branchName || profile.programName || "Not set"}</strong></div><button onClick={() => onNavigate("profile")}>Review profile <Arrow/></button></aside>
      </section>
      <section className="nd-grievance-strip"><div><span className="nd-kicker">NEED A HAND?</span><strong>Something not looking right?</strong><p>Send the Gradly team a note and we'll take a look.</p></div><button onClick={onGrievance}>Submit a grievance <Arrow/></button></section>
    </>}
    <footer className="nd-footer"><span><BrandMark/> <b>gradly<span>.</span></b></span><small>MAKE EVERY SEMESTER COUNT.</small><small>ACADEMIC PROGRESS, MADE CLEAR.</small></footer>
  </div>;
}
