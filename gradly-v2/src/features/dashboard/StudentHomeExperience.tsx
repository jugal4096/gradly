import "./StudentHomeExperience.css";

type StudentResult = { id: string; semester: number; sgpa: number; credits?: number };
type StudentProfile = { institutionName?: string; branchName?: string; programName?: string; semester?: string; scheme?: string };
type Props = {
  firstName: string;
  profile: StudentProfile;
  results: StudentResult[];
  cgpaValue: number;
  cgpaCredits: number;
  totalProgrammeSemesters: number;
  homeCreditCaption: string;
  cgpaStanding: string;
  onNavigate: (section: string) => void;
  onGrievance: () => void;
};

const tools = [
  { id:"cgpa", number:"01", title:"CGPA studio", detail:"Your cumulative performance", icon:"◒", tag:"ANALYSE" },
  { id:"tracker", number:"02", title:"Progress map", detail:"Track every semester", icon:"⌁", tag:"INSIGHTS" },
  { id:"cgpaWhatIf", number:"03", title:"What-if lab", detail:"Explore possible outcomes", icon:"⟡", tag:"SIMULATE" },
  { id:"sgpaPlanner", number:"04", title:"Grade planner", detail:"Build a target score", icon:"⌗", tag:"PLAN" },
  { id:"assistant", number:"05", title:"Gradly AI", detail:"Get help when you need it", icon:"✳", tag:"ASSIST" },
  { id:"credits", number:"06", title:"Credit compass", detail:"Know what remains", icon:"◫", tag:"DEGREE" },
];

export default function StudentHomeExperience({
  firstName, profile, results, cgpaValue, cgpaCredits, totalProgrammeSemesters,
  homeCreditCaption, cgpaStanding, onNavigate, onGrievance,
}: Props) {
  const latest = results.length ? results[results.length - 1] : null;
  const progress = Math.min(100, Math.round(results.length / Math.max(1,totalProgrammeSemesters) * 100));
  const xp = results.length * 250;
  const level = Math.floor(xp / 750) + 1;
  const levelProgress = xp % 750 / 750 * 100;
  const achievements = [
    { name:"First signal", note:"Save your first semester", unlocked:results.length >= 1, symbol:"✦" },
    { name:"Momentum", note:"Record three semesters", unlocked:results.length >= 3, symbol:"⚡" },
    { name:"On a roll", note:"Record five semesters", unlocked:results.length >= 5, symbol:"◆" },
  ];
  return <main className="neo-home">
    <section className="neo-hero">
      <div className="neo-hero-copy">
        <div className="neo-eyebrow"><i/> GRADLY / STUDENT INTELLIGENCE <span>YOUR SPACE, YOUR PACE</span></div>
        <h1>Make your<br/><em>next move</em><b>.</b></h1>
        <p className="neo-lead">Hey {firstName}. Your academic journey, decoded into a clearer picture — and a smarter next step.</p>
        <div className="neo-hero-actions">
          <button className="neo-primary" onClick={()=>onNavigate("sgpa")}>Open grade studio <span>↗</span></button>
          <button className="neo-secondary" onClick={()=>onNavigate("tracker")}>Explore progress <span>→</span></button>
        </div>
        <div className="neo-context"><span>{profile.institutionName || "Your institution"}</span><i/>{profile.branchName || profile.programName || "Academic workspace"}{profile.semester && <><i/>Semester {profile.semester}</>}</div>
        <button className="neo-grievance" onClick={onGrievance}>Need help? Submit a grievance <span>↗</span></button>
      </div>
      <div className="neo-art" aria-label="Abstract three-dimensional Gradly academic sculpture">
        <div className="neo-art-grid"/>
        <div className="neo-orbit neo-orbit-a"/><div className="neo-orbit neo-orbit-b"/>
        <div className="neo-cube"><span>G</span><i/><b/></div>
        <div className="neo-float-card neo-float-top"><small>ACADEMIC INDEX</small><strong>{latest ? latest.sgpa.toFixed(2) : "—"}<sup>/10</sup></strong><span>{latest ? "LATEST SGPA" : "AWAITING FIRST RESULT"}</span></div>
        <div className="neo-float-card neo-float-bottom"><span className="neo-mini-bars"><i/><i/><i/><i/><i/></span><div><small>SEMESTERS LOGGED</small><strong>{results.length.toString().padStart(2,"0")} / {totalProgrammeSemesters}</strong></div></div>
        <span className="neo-art-spark neo-spark-one">✳</span><span className="neo-art-spark neo-spark-two">✦</span>
        <div className="neo-art-caption"><span>01</span><i/> BUILT AROUND YOUR GROWTH</div>
      </div>
      <div className="neo-hero-index">G / 01</div>
    </section>

    <section className="neo-section neo-snapshot">
      <div className="neo-section-head"><div><span className="neo-label">THE NUMBERS THAT MATTER</span><h2>Your academic pulse<span>.</span></h2></div><button onClick={()=>onNavigate("cgpa")}>Full academic record <b>↗</b></button></div>
      <div className="neo-stat-grid">
        <button className="neo-stat neo-stat-dark" onClick={()=>onNavigate("cgpa")}><span className="neo-stat-top">01 <i>CGPA</i></span><strong>{results.length ? cgpaValue.toFixed(3) : "—"}<small>/10</small></strong><p>{results.length ? cgpaStanding : "Your cumulative score appears after your first result."}</p><span className="neo-stat-link">Explore CGPA ↗</span><span className="neo-stat-watermark">C</span></button>
        <button className="neo-stat neo-stat-cream" onClick={()=>onNavigate("sgpa")}><span className="neo-stat-top">02 <i>LATEST SGPA</i></span><strong>{latest ? latest.sgpa.toFixed(3) : "—"}<small>/10</small></strong><p>{latest ? "Semester "+latest.semester+" · "+(latest.credits||0)+" credits" : "Calculate your first semester score."}</p><span className="neo-stat-link">Open SGPA ↗</span><span className="neo-stat-watermark">S</span></button>
        <button className="neo-stat neo-stat-blue" onClick={()=>onNavigate("credits")}><span className="neo-stat-top">03 <i>CREDITS EARNED</i></span><strong>{cgpaCredits}<small>cr</small></strong><p>{homeCreditCaption}</p><span className="neo-stat-link">Credit compass ↗</span><span className="neo-stat-watermark">+</span></button>
        <button className="neo-stat neo-stat-orange" onClick={()=>onNavigate("tracker")}><span className="neo-stat-top">04 <i>DEGREE PROGRESS</i></span><strong>{progress}<small>%</small></strong><div className="neo-progress-track"><i style={{width:progress+"%"}}/></div><p>{results.length} of {totalProgrammeSemesters} semester milestones recorded</p><span className="neo-stat-link">View progress ↗</span><span className="neo-stat-watermark">↗</span></button>
      </div>
    </section>

    <section className="neo-journey">
      <div className="neo-journey-main">
        <div className="neo-label">YOUR CONSISTENCY, VISUALISED</div>
        <div className="neo-level-row"><div className="neo-level-cube"><span>LVL</span><strong>{level}</strong></div><div className="neo-xp"><strong>{xp.toLocaleString("en-IN")} <small>XP</small></strong><span>ACADEMIC EXPERIENCE</span></div><div className="neo-next-level"><strong>{Math.round(levelProgress)}%</strong><span>TO LEVEL {level+1}</span></div></div>
        <div className="neo-xp-track"><i style={{width:levelProgress+"%"}}/></div>
        <p>{results.length ? "Every saved semester adds 250 XP. Keep showing up — progress compounds." : "Your first saved semester starts the journey. Your progress will build here."}</p>
      </div>
      <div className="neo-achievements">
        <div className="neo-achievement-heading"><div><span className="neo-label">MILESTONES</span><h3>Achievement vault</h3></div><strong>{achievements.filter(a=>a.unlocked).length}/3</strong></div>
        {achievements.map(item=><div className={"neo-achievement"+(item.unlocked?" is-unlocked":"")} key={item.name}><span>{item.unlocked?item.symbol:"◇"}</span><div><strong>{item.name}</strong><small>{item.note}</small></div><b>{item.unlocked?"UNLOCKED":"LOCKED"}</b></div>)}
      </div>
    </section>

    <section className="neo-section neo-next">
      <div className="neo-section-head"><div><span className="neo-label">CHOOSE YOUR NEXT PLAY</span><h2>Make it count<span>.</span></h2><p>Three ways to turn your numbers into a plan.</p></div><span className="neo-section-count">02 / ACTION</span></div>
      <div className="neo-action-grid">
        <button className="neo-action neo-action-green" onClick={()=>onNavigate("sgpa")}><span className="neo-action-no">A / 01</span><div className="neo-action-icon">∑</div><strong>Build your SGPA</strong><p>Enter grades, review credits and calculate your semester score.</p><span className="neo-action-bottom">START GRADE ENTRY <b>↗</b></span><i className="neo-action-orb"/></button>
        <button className="neo-action neo-action-sand" onClick={()=>onNavigate("sgpaWhatIf")}><span className="neo-action-no">B / 02</span><div className="neo-action-icon">⌁</div><strong>Run a what-if</strong><p>Experiment with grade combinations before the results arrive.</p><span className="neo-action-bottom">TEST A SCENARIO <b>↗</b></span><i className="neo-action-orb"/></button>
        <button className="neo-action neo-action-ink" onClick={()=>onNavigate("planner")}><span className="neo-action-no">C / 03</span><div className="neo-action-icon">◈</div><strong>Plan your CGPA</strong><p>Set a target and map a realistic route to reach it.</p><span className="neo-action-bottom">DESIGN YOUR PLAN <b>↗</b></span><i className="neo-action-orb"/></button>
      </div>
    </section>

    <section className="neo-section neo-toolkit">
      <div className="neo-section-head"><div><span className="neo-label">THE GRADLY TOOLBOX</span><h2>Tools for the bigger picture<span>.</span></h2><p>One connected workspace. No unnecessary noise.</p></div><span className="neo-section-count">06 MODULES</span></div>
      <div className="neo-tool-grid">{tools.map(item=><button key={item.id} className="neo-tool" onClick={()=>onNavigate(item.id)}><span className="neo-tool-index">{item.number}</span><span className="neo-tool-icon">{item.icon}</span><div><small>{item.tag}</small><strong>{item.title}</strong><p>{item.detail}</p></div><b>↗</b></button>)}</div>
    </section>

    <section className="neo-bottom">
      <div className="neo-history">
        <div className="neo-section-head"><div><span className="neo-label">YOUR RECENT ACTIVITY</span><h2>Semester log<span>.</span></h2></div><button onClick={()=>onNavigate("tracker")}>View all ↗</button></div>
        {results.length ? [...results].slice(-4).reverse().map(result=><div className="neo-result" key={result.id}><span>S{String(result.semester).padStart(2,"0")}</span><div><strong>Semester {result.semester}</strong><small>{result.credits||0} registered credits · Saved result</small></div><strong className="neo-result-score">{Number(result.sgpa).toFixed(3)}<small> SGPA</small></strong><b>↗</b></div>) : <div className="neo-empty"><span>✦</span><div><strong>Your timeline starts with one result.</strong><p>Save your first semester and your academic story will appear here.</p></div><button onClick={()=>onNavigate("sgpa")}>Add result ↗</button></div>}
      </div>
      <aside className="neo-profile">
        <span className="neo-label">YOUR ACADEMIC IDENTITY</span><div className="neo-profile-glyph">◎</div><h3>Keep your details in sync.</h3><p>Your institute, programme and scheme help Gradly map the right curriculum and credit requirements.</p>
        <div><small>INSTITUTION</small><strong>{profile.institutionName||"Not set"}</strong></div><div><small>PROGRAMME / BRANCH</small><strong>{profile.branchName||profile.programName||"Not set"}</strong></div>
        <button onClick={()=>onNavigate("profile")}>Review profile <b>↗</b></button>
      </aside>
    </section>
    <footer className="neo-footer"><span>GRADLY / ACADEMIC INTELLIGENCE</span><span>BUILT FOR YOUR NEXT CHAPTER <b>✳</b></span></footer>
  </main>;
}
