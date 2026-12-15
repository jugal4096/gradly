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

const destinations = [
  { id: "sgpa", number: "01", title: "Semester score", desc: "Enter grades and calculate your SGPA.", symbol: "∑", color: "acid" },
  { id: "cgpa", number: "02", title: "Cumulative score", desc: "Understand your overall academic standing.", symbol: "◉", color: "blue" },
  { id: "sgpaWhatIf", number: "03", title: "What-if lab", desc: "Experiment with grades before results day.", symbol: "⌁", color: "orange" },
  { id: "planner", number: "04", title: "Target planner", desc: "Work backwards from the CGPA you want.", symbol: "↗", color: "pink" },
  { id: "tracker", number: "05", title: "Progress log", desc: "See your semester-by-semester journey.", symbol: "▥", color: "violet" },
  { id: "credits", number: "06", title: "Credit map", desc: "Check earned credits against your degree.", symbol: "▤", color: "teal" },
];

function GradlyGlyph() {
  return <span className="nx-glyph" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M8 17.5 24 9l16 8.5-16 8.7L8 17.5Z" fill="currentColor"/><path d="M14 21v9.2c5.7 4.7 14.3 4.7 20 0V21l-10 5.4L14 21Z" fill="currentColor" opacity=".9"/><path d="M39.5 19v10" stroke="#D9FF55" strokeWidth="3" strokeLinecap="round"/><circle cx="39.5" cy="32.5" r="3" fill="#D9FF55"/></svg></span>;
}

export default function StudentDashboardHome({ firstName, isGuest, results, profile, cgpaValue, cgpaCredits, totalProgrammeSemesters, homeCreditCaption, cgpaStanding, guestId, onNavigate, onGrievance, onLogin }: Props) {
  const latest = results.length ? [...results].sort((a,b)=>b.semester-a.semester)[0] : null;
  const ordered = [...results].sort((a,b)=>a.semester-b.semester);
  const recent = [...ordered].slice(-5);
  const weighted = results.reduce((sum,row)=>sum+row.sgpa*row.credits,0);
  const progress = Math.min(100,Math.round(results.length/Math.max(1,totalProgrammeSemesters)*100));
  const maxSgpa = Math.max(10,...recent.map(row=>row.sgpa));
  const currentSemester = Number(profile.semester)|| (latest?.semester||1);
  return <div className="nx-home">
    <div className="nx-page-intro">
      <div className="nx-brandline"><GradlyGlyph/><span>gradly<span className="nx-brand-dot">.</span></span><i/> <small>ACADEMIC OPERATING SYSTEM</small></div>
      <div className="nx-intro-right"><span className="nx-status-dot"/>{isGuest ? "GUEST PREVIEW" : "STUDENT WORKSPACE"}<span className="nx-date-label">· YOUR PROGRESS, IN FOCUS</span></div>
    </div>

    <section className="nx-hero">
      <div className="nx-hero-grid" aria-hidden="true"/>
      <div className="nx-hero-copy">
        <div className="nx-overline"><span>GRADLY / 01</span><i/> {isGuest ? "OPEN YOUR WORKSPACE" : "YOUR ACADEMIC CONTROL ROOM"}</div>
        <h1>{isGuest ? <>Make your<br/><em>next move.</em></> : <>Good to see you,<br/><em>{firstName || "scholar"}.</em></>}</h1>
        <p>{isGuest ? "Try the tools, run the numbers and get a feel for your academic journey. Your guest calculations stay on this device." : "Your semesters. Your targets. Your next big move. One clear view of the work that takes you there."}</p>
        <div className="nx-hero-buttons">
          <button className="nx-cta" onClick={()=>onNavigate("sgpa")}>{isGuest ? "Run a calculation" : "Open SGPA workspace"}<span>↗</span></button>
          {isGuest ? <button className="nx-quiet-cta" onClick={onLogin}>Sign in to unlock Gradly <span>→</span></button> : <button className="nx-quiet-cta" onClick={()=>onNavigate("tracker")}>View my journey <span>→</span></button>}
        </div>
        <div className="nx-hero-foot"><span>{isGuest ? "GUEST ID" : "INSTITUTION"}</span><b>{isGuest ? guestId || "LOCAL GUEST" : profile.institutionName || "Academic workspace"}</b><i/ ><span>{isGuest ? "LOCAL SESSION" : profile.branchName || profile.programName || "STUDENT"}</span></div>
      </div>
      <div className="nx-object" aria-hidden="true">
        <div className="nx-object-orbit nx-orbit-1"/><div className="nx-object-orbit nx-orbit-2"/><div className="nx-object-orbit nx-orbit-3"/>
        <div className="nx-object-core"><div className="nx-core-top"/><div className="nx-core-face"><span>G</span><small>GRADLY</small></div><div className="nx-core-side"/></div>
        <div className="nx-object-tag nx-tag-score"><small>LAST RECORDED SGPA</small><strong>{latest ? latest.sgpa.toFixed(2) : "—"}</strong><i>{latest ? "SEMESTER "+latest.semester : "READY WHEN YOU ARE"}</i></div>
        <div className="nx-object-tag nx-tag-level"><small>ACADEMIC MOMENTUM</small><strong>{results.length ? String(results.length).padStart(2,"0") : "00"}<span> / {totalProgrammeSemesters}</span></strong><i>SEMESTERS LOGGED</i></div>
        <span className="nx-object-star nx-star-one">✳</span><span className="nx-object-star nx-star-two">✦</span>
      </div>
      <div className="nx-hero-index"><b>01</b><span>START WITH CLARITY</span></div>
    </section>

    <section className="nx-section nx-overview">
      <div className="nx-section-head"><div><span className="nx-section-kicker">01 — THE NUMBERS</span><h2>Your academic pulse</h2></div><button className="nx-text-link" onClick={()=>onNavigate("cgpa")}>Open full record <span>↗</span></button></div>
      {isGuest ? <div className="nx-guest-stats">
        <button onClick={()=>onNavigate("sgpa")}><small>SGPA CALCULATOR</small><strong>10.00<span>/10</span></strong><i>Start with a semester score ↗</i></button>
        <button onClick={()=>onNavigate("cgpa")}><small>CGPA CALCULATOR</small><strong>—<span>/10</span></strong><i>Build a cumulative score ↗</i></button>
        <button onClick={onLogin}><small>YOUR FULL WORKSPACE</small><strong>∞</strong><i>Sign in to save your journey ↗</i></button>
      </div> : <div className="nx-stat-grid">
        <button className="nx-stat nx-stat-main" onClick={()=>onNavigate("cgpa")}><span className="nx-stat-label">CUMULATIVE PERFORMANCE <b>↗</b></span><strong>{results.length ? cgpaValue.toFixed(2) : "—"}<small>/10</small></strong><i>{results.length ? cgpaStanding : "Save your first semester result"}</i><span className="nx-stat-watermark">CG</span></button>
        <button className="nx-stat nx-stat-white" onClick={()=>onNavigate("sgpa")}><span className="nx-stat-label">LATEST SGPA <b>↗</b></span><strong>{latest ? latest.sgpa.toFixed(2) : "—"}<small>/10</small></strong><i>{latest ? "Semester "+latest.semester : "No saved result yet"}</i><span className="nx-stat-mark">∑</span></button>
        <button className="nx-stat nx-stat-white" onClick={()=>onNavigate("credits")}><span className="nx-stat-label">CREDITS EARNED <b>↗</b></span><strong>{cgpaCredits}<small>cr</small></strong><i>{homeCreditCaption}</i><span className="nx-stat-mark">▤</span></button>
        <button className="nx-stat nx-stat-white" onClick={()=>onNavigate("tracker")}><span className="nx-stat-label">DEGREE PROGRESS <b>↗</b></span><strong>{progress}<small>%</small></strong><div className="nx-progress"><i style={{width:progress+"%"}}/></div><i>{results.length} of {totalProgrammeSemesters} semesters recorded</i><span className="nx-stat-mark">↗</span></button>
      </div>}
    </section>

    {!isGuest && <section className="nx-journey">
      <div className="nx-journey-copy"><span className="nx-section-kicker">02 — THE JOURNEY</span><h2>{results.length ? "Progress isn't always loud. It adds up." : "Every strong academic story starts somewhere."}</h2><p>{results.length ? weighted.toFixed(1)+" weighted grade points recorded across "+results.length+" semester"+(results.length===1?"":"s")+". Keep building your momentum." : "Save your first semester result to start building a clear picture of your academic progress."}</p><button onClick={()=>onNavigate(results.length?"tracker":"sgpa")}>{results.length ? "Explore semester history" : "Add your first result"} <span>↗</span></button></div>
      <div className="nx-chart-panel"><div className="nx-chart-heading"><span>SEMESTER PERFORMANCE</span><b>{results.length ? "LIVE RECORD" : "NO DATA YET"}</b></div>
        {recent.length ? <div className="nx-chart">{recent.map(row=><div className="nx-chart-item" key={row.id}><div className="nx-chart-value">{row.sgpa.toFixed(2)}</div><div className="nx-chart-track"><i style={{height:Math.max(4,row.sgpa/maxSgpa*100)+"%"}}/></div><small>SEM {row.semester}</small></div>)}</div> : <div className="nx-chart-empty"><span>∑</span><p>Your saved SGPA scores will appear here.</p></div>}
        <div className="nx-chart-axis"><span>0.0</span><span>10.0 SCALE</span></div>
      </div>
    </section>}

    <section className="nx-section nx-tools-section">
      <div className="nx-section-head"><div><span className="nx-section-kicker">03 — THE TOOLKIT</span><h2>Pick your next move.</h2><p>Focused tools for every part of your academic journey.</p></div><span className="nx-section-count">06 TOOLS / ONE WORKSPACE</span></div>
      <div className="nx-tools-grid">{destinations.map(item=><button key={item.id} className={"nx-tool nx-tool-"+item.color} onClick={()=>onNavigate(item.id)}><span className="nx-tool-number">{item.number}</span><span className="nx-tool-symbol">{item.symbol}</span><strong>{item.title}</strong><p>{item.desc}</p><span className="nx-tool-arrow">↗</span></button>)}</div>
    </section>

    <section className="nx-bottom">
      <div className="nx-activity">
        <div className="nx-section-head"><div><span className="nx-section-kicker">04 — YOUR RECORD</span><h2>Recent semesters</h2></div><button className="nx-text-link" onClick={()=>onNavigate("tracker")}>Full timeline ↗</button></div>
        {ordered.length ? <div className="nx-record-list">{[...ordered].slice(-4).reverse().map((row,index)=><div className="nx-record" key={row.id}><span className="nx-record-index">{String(row.semester).padStart(2,"0")}</span><div><strong>Semester {row.semester}</strong><small>{row.credits} credits · {index===0?"Most recent saved result":"Academic record"}</small></div><b>{row.sgpa.toFixed(2)}<small>SGPA</small></b><span className="nx-record-arrow">↗</span></div>)}</div> : <div className="nx-record-empty"><span>◎</span><div><strong>No semester records yet.</strong><p>Your saved results will become your progress timeline.</p></div><button onClick={()=>onNavigate("sgpa")}>Create first record ↗</button></div>}
      </div>
      <aside className="nx-profile">
        <span className="nx-profile-code">PROFILE / 00{currentSemester}</span><div className="nx-profile-stamp"><GradlyGlyph/></div><span className="nx-section-kicker">ACADEMIC IDENTITY</span><h3>Know your<br/>starting point.</h3><div><small>INSTITUTION</small><b>{profile.institutionName || "Not set"}</b></div><div><small>PROGRAMME / BRANCH</small><b>{profile.branchName || profile.programName || "Not set"}</b></div><button onClick={()=>onNavigate("profile")}>Review profile <span>↗</span></button>
      </aside>
    </section>

    {!isGuest && <section className="nx-support"><div><span className="nx-section-kicker">GRADLY SUPPORT</span><strong>Something doesn't look right?</strong><p>Send the team a note and we'll take a look.</p></div><button onClick={onGrievance}>Report an issue <span>↗</span></button></section>}
    {isGuest && <section className="nx-guest-banner"><div><span className="nx-section-kicker">READY FOR THE FULL EXPERIENCE?</span><h2>Your progress deserves a permanent home.</h2><p>Sign in to save your academic record, unlock every planner and continue your journey across devices.</p></div><button onClick={onLogin}>Unlock Gradly <span>↗</span></button></section>}
    <footer className="nx-footer"><span><GradlyGlyph/> <b>gradly<span>.</span></b></span><small>MAKE EVERY SEMESTER COUNT.</small><small>ACADEMIC CLARITY / BUILT FOR WHAT'S NEXT</small></footer>
  </div>;
}
