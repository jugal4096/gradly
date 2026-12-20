import "./StudentDashboardHome.css";

type HomeResult = { id:string; semester:number; sgpa:number; credits:number; savedAt:string };
type HomeProfile = { institutionName:string; programName:string; branchName:string; semester:string; scheme:string; admissionMode?:string; enrollment?:string };
type Props = {
 firstName:string; isGuest:boolean; results:HomeResult[]; profile:HomeProfile;
 cgpaValue:number; cgpaCredits:number; totalProgrammeSemesters:number;
 homeCreditCaption:string; cgpaStanding:string; guestId:string;
 onNavigate:(section:string)=>void; onGrievance:()=>void; onLogin:()=>void; widgets:Record<string,boolean>;
};

const destinations = [
 {id:"sgpa",code:"A1",title:"SGPA calculator",desc:"Build a semester score from your course grades.",meta:"CALCULATE"},
 {id:"cgpa",code:"A2",title:"CGPA overview",desc:"See your cumulative performance and standing.",meta:"ANALYSE"},
 {id:"sgpaWhatIf",code:"A3",title:"What-if simulator",desc:"Model possible grades before the result arrives.",meta:"EXPERIMENT"},
 {id:"planner",code:"A4",title:"Target planner",desc:"Map the grades needed to reach your goal.",meta:"PLAN"},
 {id:"tracker",code:"A5",title:"Semester tracker",desc:"Follow your academic record over time.",meta:"TRACK"},
 {id:"credits",code:"A6",title:"Credit ledger",desc:"Review earned credits and degree completion.",meta:"REVIEW"}
];

function BrandMark(){
 return <span className="atlas-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M4 9.5 16 3l12 6.5L16 16 4 9.5Z" fill="currentColor"/><path d="M8 13v7c4.5 4 11.5 4 16 0v-7l-8 4.4L8 13Z" fill="currentColor"/><path d="M27 11v8" stroke="#ff704b" strokeWidth="2" strokeLinecap="round"/></svg></span>;
}

export default function StudentDashboardHome({firstName,isGuest,results,profile,cgpaValue,cgpaCredits,totalProgrammeSemesters,homeCreditCaption,cgpaStanding,guestId,onNavigate,onGrievance,onLogin,widgets}:Props){
 const ordered=[...results].sort((a,b)=>a.semester-b.semester);
 const recent=ordered.slice(-6);
 const latest=recent.length?recent[recent.length-1]:null;
 const isDse=/\\bDSE\\b|DIRECT\\s+SECOND\\s+YEAR|SECOND\\s+YEAR\\s+DIRECT/i.test(profile.admissionMode||"")||String(profile.enrollment||"").trim().toUpperCase().replace(/\\s+/g,"")[4]==="S";
 const firstDegreeSemester=isDse?3:1;
 const currentSemester=Math.max(firstDegreeSemester,Number(profile.semester)||latest?.semester||firstDegreeSemester);
 const completedSemesters=Math.max(0,Math.min(totalProgrammeSemesters,currentSemester-firstDegreeSemester));
 const progress=Math.min(100,Math.round(completedSemesters/Math.max(1,totalProgrammeSemesters)*100));
 const maxSgpa=Math.max(10,...recent.map(row=>row.sgpa));
 return <div className="atlas-home">
  <section className="atlas-intro">
   <div className="atlas-intro-main">
    <div className="atlas-eyebrow"><span>OVERVIEW</span><i/>{isGuest?"A SPACE TO EXPLORE":"ACADEMIC YEAR · PERSONAL DASHBOARD"}</div>
    <h1>{isGuest?<>Make your<br/><em>next move.</em></>:<>The work<br/>is <em>adding up.</em></>}</h1>
    <p>{isGuest?"Explore your academic toolkit. Run a calculation, understand your scores and see what Gradly can do.":"Welcome back, "+(firstName||"student")+". A clear view of where you stand — and what to focus on next."}</p>
    <div className="atlas-intro-actions"><button className="atlas-primary" onClick={()=>onNavigate("sgpa")}>{isGuest?"Try the calculator":"Calculate semester SGPA"} <span>↗</span></button>{isGuest?<button className="atlas-link-button" onClick={onLogin}>Sign in to save your work <span>→</span></button>:<button className="atlas-link-button" onClick={()=>onNavigate("tracker")}>View academic history <span>→</span></button>}</div>
   </div>
   <aside className="atlas-snapshot">
    <div className="atlas-snapshot-top"><span>PERSONAL SNAPSHOT</span><b>0{currentSemester}</b></div>
    <div className="atlas-snapshot-score"><small>{isGuest?"SAMPLE SGPA":"LATEST SGPA"}</small><strong>{latest?latest.sgpa.toFixed(2):"—"}<i>/10</i></strong></div>
    <div className="atlas-snapshot-divider"/>
    <div className="atlas-snapshot-foot"><span>{latest?"SEMESTER "+latest.semester:"NO RESULT SAVED"}</span><span>{results.length?results.length+" RECORD"+(results.length===1?"":"S"):"READY TO BEGIN"}</span></div>
    <div className="atlas-snapshot-bars" aria-hidden="true">{[0,1,2,3,4,5,6,7,8,9,10,11].map(n=><i key={n} style={{height:(latest?18+((latest.sgpa*(n+3)*7)%54):18+(n*13)%36)+"%"}}/>)}</div>
   </aside>
   <div className="atlas-intro-index"><span>01</span><span>ACADEMIC<br/>OVERVIEW</span></div>
  </section>
  {widgets.metrics!==false&&<section className="atlas-metrics" aria-label="Academic metrics">
   {isGuest?<>
    <button onClick={()=>onNavigate("sgpa")}><small>SGPA CALCULATOR</small><strong>10.00<span>/10</span></strong><i>Explore the calculator ↗</i></button>
    <button onClick={()=>onNavigate("cgpa")}><small>CGPA OVERVIEW</small><strong>—<span>/10</span></strong><i>Understand your score ↗</i></button>
    <button onClick={onLogin}><small>SAVED RECORDS</small><strong>∞</strong><i>Sign in to keep your work ↗</i></button>
   </>:<>
    <button onClick={()=>onNavigate("cgpa")}><small>CUMULATIVE GPA <b>↗</b></small><strong>{results.length?cgpaValue.toFixed(2):"—"}<span>/10</span></strong><i>{results.length?cgpaStanding:"Awaiting first saved result"}</i></button>
    <button onClick={()=>onNavigate("sgpa")}><small>LAST SEMESTER <b>↗</b></small><strong>{latest?latest.sgpa.toFixed(2):"—"}<span>/10</span></strong><i>{latest?"Semester "+latest.semester:"No saved SGPA yet"}</i></button>
    <button onClick={()=>onNavigate("credits")}><small>CREDITS EARNED <b>↗</b></small><strong>{cgpaCredits}<span>CR</span></strong><i>{homeCreditCaption}</i></button>
    <button onClick={()=>onNavigate("tracker")}><small>DEGREE COMPLETION <b>↗</b></small><strong>{progress}<span>%</span></strong><i>{completedSemesters} / {totalProgrammeSemesters} semesters completed</i></button>
   </>}
  </section>}
  {!isGuest&&widgets.performance!==false&&<section className="atlas-performance">
   <div className="atlas-section-heading"><div><span>02 / PERFORMANCE</span><h2>A record in progress.</h2></div><button onClick={()=>onNavigate("tracker")}>Full academic history ↗</button></div>
   <div className="atlas-performance-body">
    <div className="atlas-chart-area"><div className="atlas-chart-labels"><span>SGPA · SCALE OF 10</span><span>{recent.length?"LATEST "+recent.length+" SEMESTERS":"NO DATA AVAILABLE"}</span></div>
     {recent.length?<div className="atlas-bars">{recent.map(row=><div className="atlas-bar-item" key={row.id}><strong>{row.sgpa.toFixed(2)}</strong><div className="atlas-bar-track"><i style={{height:Math.max(3,row.sgpa/maxSgpa*100)+"%"}}/></div><small>SEM {row.semester}</small></div>)}</div>:<div className="atlas-chart-empty"><span>—</span><p>Your semester scores will appear here after you save a result.</p><button onClick={()=>onNavigate("sgpa")}>Create first result ↗</button></div>}
     <div className="atlas-chart-scale"><span>0</span><span>5</span><span>10</span></div>
    </div>
    <aside className="atlas-progress-note"><span>DEGREE PROGRESS</span><strong>{progress}<small>%</small></strong><div className="atlas-progress-line"><i style={{width:progress+"%"}}/></div><p>{completedSemesters} of {totalProgrammeSemesters} semesters completed. Semester {currentSemester} is currently in progress.</p><button onClick={()=>onNavigate("credits")}>Review credit ledger <b>↗</b></button></aside>
   </div>
  </section>}
  {widgets.toolkit!==false&&<section className="atlas-toolkit">
   <div className="atlas-section-heading"><div><span>03 / YOUR TOOLKIT</span><h2>Choose a direction.</h2><p>Six focused tools. One connected academic workspace.</p></div><span className="atlas-section-aside">SELECT A TOOL <b>↓</b></span></div>
   <div className="atlas-tool-list">{destinations.map(item=><button key={item.id} className="atlas-tool-row" onClick={()=>onNavigate(item.id)}><span className="atlas-tool-code">{item.code}</span><span className="atlas-tool-title">{item.title}<small>{item.desc}</small></span><span className="atlas-tool-meta">{item.meta}</span><span className="atlas-tool-arrow">↗</span></button>)}</div>
  </section>}
  {(widgets.records!==false||widgets.identity!==false)&&<section className="atlas-lower">
   {widgets.records!==false&&<div className="atlas-records">
    <div className="atlas-section-heading"><div><span>04 / RECORDS</span><h2>Recently saved.</h2></div><button onClick={()=>onNavigate("tracker")}>View all ↗</button></div>
    {ordered.length?<div className="atlas-record-table"><div className="atlas-record-head"><span>SEMESTER</span><span>CREDITS</span><span>SGPA</span><span>STATUS</span></div>{[...ordered].slice(-4).reverse().map(row=><div className="atlas-record-row" key={row.id}><strong>Semester {row.semester}</strong><span>{row.credits}</span><b>{row.sgpa.toFixed(2)}</b><small><i/> SAVED</small></div>)}</div>:<div className="atlas-empty-record"><span>01</span><div><strong>Your record starts here.</strong><p>Save a semester result and it will appear in this space.</p></div><button onClick={()=>onNavigate("sgpa")}>Add first result ↗</button></div>}
   </div>}
   {widgets.identity!==false&&<aside className="atlas-identity"><span className="atlas-identity-kicker">ACADEMIC IDENTITY / 0{currentSemester}</span><BrandMark/><h3>{isGuest?"Explore without limits.":"Your foundation."}</h3><div><small>INSTITUTION</small><strong>{isGuest?"Guest workspace":profile.institutionName||"Not set"}</strong></div><div><small>PROGRAMME / BRANCH</small><strong>{isGuest?guestId||"Local guest":profile.branchName||profile.programName||"Not set"}</strong></div><button onClick={()=>isGuest?onLogin():onNavigate("settings")}>{isGuest?"Sign in to personalise":"View academic profile"} ↗</button></aside>}
  </section>}
  {widgets.support!==false&&(isGuest?<section className="atlas-guest-callout"><div><span>YOUR WORK SHOULD TRAVEL WITH YOU</span><h2>Make Gradly yours.</h2><p>Sign in to save your academic record, unlock every tool and continue across devices.</p></div><button onClick={onLogin}>Unlock your workspace ↗</button></section>:<section className="atlas-help"><div><span>NEED A HAND?</span><strong>Something not looking right?</strong><p>Send the Gradly team a note and we’ll help you sort it out.</p></div><button onClick={onGrievance}>Contact support ↗</button></section>)}
  <footer className="atlas-footer"><span><BrandMark/> gradly<span>.</span></span><small>ACADEMIC CLARITY, WITHOUT THE NOISE.</small><small>BUILT FOR YOUR NEXT CHAPTER · 2026</small></footer>
 </div>;
}