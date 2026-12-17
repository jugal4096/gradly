import { useEffect, useState, type CSSProperties, type ReactNode, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../config/firebase";
import "./SettingsCenter.css";

type StudentProfile = {
  institutionName?: string; enrollment?: string; programName?: string; branchName?: string;
  admissionMode?: string; scheme?: string; semester?: string; admissionYear?: string;
  institutionId?: string; curriculumId?: string;
};
type StudentUser = { uid: string; email?: string | null; displayName?: string | null; emailVerified?: boolean; providerData?: Array<{providerId?:string}>; getIdToken: () => Promise<string> };
type Props = {
  profile: StudentProfile; user: StudentUser | null; api: string; isGuest: boolean;
  themeMode: "light" | "dark" | "system"; setThemeMode: (v: "light" | "dark" | "system") => void;
  fontFamily: string; setFontFamily: (v: string) => void; textSize: number; setTextSize: (v: number) => void;
  onDeleteAccount: () => Promise<void>; deletingAccount: boolean;
};
type SectionId = "overview" | "academic" | "appearance" | "sound" | "notifications" | "account" | "feedback" | "help";
const sections: {id:SectionId;title:string;description:string;icon:string}[] = [
  {id:"academic",title:"Academic Profile",description:"Verified academic identity and correction requests",icon:"▤"},
  {id:"appearance",title:"Appearance & Display",description:"Themes, colours, dashboard and accessibility",icon:"◐"},
  {id:"sound",title:"Sound & Vibration",description:"Sound packs, custom effects and haptics",icon:"♫"},
  {id:"notifications",title:"Notifications & Reminders",description:"Academic alerts, schedules and quiet hours",icon:"♧"},
  {id:"account",title:"Account Management",description:"Login, security, privacy and account controls",icon:"◇"},
  {id:"feedback",title:"Report Bugs & Feedback",description:"Report problems and track your submissions",icon:"⚑"},
  {id:"help",title:"Help Centre & About Gradly",description:"Guides, support, version and release notes",icon:"?"},
];
const soundPacks = [
  {id:"classic",name:"Classic",copy:"Professional, familiar notification tones"},
  {id:"minimal",name:"Minimal",copy:"Soft and unobtrusive feedback"},
  {id:"digital",name:"Digital",copy:"Modern electronic tones"},
  {id:"playful",name:"Playful",copy:"Friendly and energetic effects"},
  {id:"premium",name:"Premium",copy:"Elegant, refined chimes"},
];
const soundEvents = [
  {id:"click",name:"Interface interaction",description:"Optional feedback for selected actions"},
  {id:"success",name:"Successful save",description:"When a change or record is saved"},
  {id:"calculation",name:"Calculation complete",description:"When an SGPA or CGPA calculation finishes"},
  {id:"warning",name:"Warning or error",description:"When an action needs attention"},
  {id:"notification",name:"New notification",description:"For incoming Gradly alerts"},
  {id:"achievement",name:"Achievement",description:"For milestones and celebrations"},
];
const eventFrequencies = [
  {id:"calendar",label:"Academic calendar events",detail:"Upcoming holidays, events and important dates"},
  {id:"exams",label:"Examination reminders",detail:"Exam schedules and examination-related updates"},
  {id:"results",label:"Result updates",detail:"Result availability and academic record updates"},
  {id:"deadlines",label:"Assignments and project deadlines",detail:"Important academic due dates"},
  {id:"announcements",label:"Institute announcements",detail:"Notices and important institutional updates"},
  {id:"gradly",label:"Gradly product updates",detail:"New features, maintenance and service notices"},
];
const defaultEvents = Object.fromEntries(eventFrequencies.map(x=>[x.id,true]));
const readJson = <T extends object,>(key:string,fallback:T):T => { try { const value=localStorage.getItem(key); return value?{...fallback,...JSON.parse(value)}:fallback; } catch { return fallback; } };
function playTone(event:string,pack:string,volume:number) {
  try {
    const Ctx = window.AudioContext || (window as typeof window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const patterns:Record<string,number[]> = {
      classic:[880,1174.66], minimal:[659.25], digital:[523.25,783.99,1046.5],
      playful:[659.25,880,1174.66,987.77], premium:[783.99,987.77,1174.66],
    };
    const notes=patterns[pack]||patterns.classic;
    const frequencies=event==="warning"?[440,349.23]:event==="achievement"?[659.25,783.99,987.77,1318.51]:notes;
    const now=ctx.currentTime;
    frequencies.forEach((hz,i)=>{
      const osc=ctx.createOscillator(), gain=ctx.createGain();
      osc.type=pack==="digital"?"triangle":"sine"; osc.frequency.value=hz;
      const start=now+i*.105, peak=Math.max(.0005,Math.min(.12,volume/100*.075));
      gain.gain.setValueAtTime(.0001,start); gain.gain.exponentialRampToValueAtTime(peak,start+.018);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.17);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(start); osc.stop(start+.18);
    });
    window.setTimeout(()=>void ctx.close(),800);
  } catch { /* Audio preview is optional. */ }
}
function Toggle({checked,onChange,label,description}:{checked:boolean;onChange:(v:boolean)=>void;label:string;description?:string}) {
  return <label className="gsc-toggle-row"><span><strong>{label}</strong>{description&&<small>{description}</small>}</span><button type="button" role="switch" aria-checked={checked} className={"gsc-switch "+(checked?"on":"")} onClick={()=>onChange(!checked)}><i/></button></label>;
}
function SettingCard({title,description,children}:{title:string;description?:string;children:ReactNode}) {
  return <section className="gsc-card"><header><div><h2>{title}</h2>{description&&<p>{description}</p>}</div></header>{children}</section>;
}
export default function SettingsCenter(props:Props) {
  const { signOut } = useAuth();
  const {profile,user,api,isGuest,themeMode,setThemeMode,fontFamily,setFontFamily,textSize,setTextSize,onDeleteAccount,deletingAccount}=props;
  const [active,setActive]=useState<SectionId>("overview");
  const [accent,setAccent]=useState(()=>localStorage.getItem("gradly_accent")||"blue");
  const [density,setDensity]=useState(()=>localStorage.getItem("gradly_density")||"comfortable");
  const [reducedMotion,setReducedMotion]=useState(()=>localStorage.getItem("gradly_reduced_motion")==="true");
  const [landing,setLanding]=useState(()=>localStorage.getItem("gradly_default_landing")||"home");
  const [widgets,setWidgets]=useState<Record<string,boolean>>(()=>readJson("gradly_dashboard_widgets",{metrics:true,performance:true,toolkit:true,records:true,identity:true,support:true}));
  const [sound,setSound]=useState(()=>readJson("gradly_sound_preferences",{enabled:true,volume:65,pack:"classic",haptics:false,assignments:{}} as {enabled:boolean;volume:number;pack:string;haptics:boolean;assignments:Record<string,string>}));
  const [notifications,setNotifications]=useState(()=>readJson("gradly_notification_preferences",{enabled:true,events:defaultEvents,leadTime:"1day",quiet:false,quietStart:"22:00",quietEnd:"07:00",inApp:true,push:false} as {enabled:boolean;events:Record<string,boolean>;leadTime:string;quiet:boolean;quietStart:string;quietEnd:string;inApp:boolean;push:boolean}));
  const [permission,setPermission]=useState<NotificationPermission| "unsupported">(()=>("Notification" in window?Notification.permission:"unsupported"));
  const [correctionField,setCorrectionField]=useState("enrollment");
  const [correctionValue,setCorrectionValue]=useState("");
  const [correctionReason,setCorrectionReason]=useState("");
  const [correctionBusy,setCorrectionBusy]=useState(false);
  const [correctionRows,setCorrectionRows]=useState<Array<Record<string,unknown>>>([]);
  const [correctionMessage,setCorrectionMessage]=useState("");
  const [feedbackType,setFeedbackType]=useState("BUG");
  const [feedbackCategory,setFeedbackCategory]=useState("OTHER");
  const [feedbackTitle,setFeedbackTitle]=useState("");
  const [feedbackMessage,setFeedbackMessage]=useState("");
  const [feedbackBusy,setFeedbackBusy]=useState(false);
  const [feedbackNotice,setFeedbackNotice]=useState("");
  const [feedbackRows,setFeedbackRows]=useState<Array<Record<string,unknown>>>([]);
  const [passwordNotice,setPasswordNotice]=useState("");
  const [faqOpen,setFaqOpen]=useState("sgpa");
  const [saved,setSaved]=useState("All changes are saved automatically.");

  const profileRows=[
    ["Student name",user?.displayName||"Not available"],["Email",user?.email||"Not available"],
    ["Institute",profile.institutionName||"Not available"],["Enrollment number",profile.enrollment||"Not available"],
    ["Programme",profile.programName||"Not available"],["Branch",profile.branchName||"Not available"],
    ["Admission type",profile.admissionMode||"Not available"],["Academic scheme",profile.scheme||"Not available"],
    ["Admission year",profile.admissionYear||"Not available"],["Current semester",profile.semester||"Not available"],
  ];
  const currentSection=sections.find(s=>s.id===active);
  const saveLocal=(key:string,value:unknown)=>{localStorage.setItem(key,JSON.stringify(value));setSaved("Saved just now");};
  useEffect(()=>{document.documentElement.dataset.gradlyAccent=accent;document.documentElement.dataset.gradlyDensity=density;document.documentElement.style.setProperty("--sp-accent",({blue:"#3977e8",violet:"#8062df",emerald:"#159b78",rose:"#dc6485",amber:"#c58a28",cyan:"#159bb8"} as Record<string,string>)[accent]||"#3977e8");document.documentElement.classList.toggle("gradly-reduced-motion",reducedMotion);},[accent,density,reducedMotion]);
  useEffect(()=>{if(active!=="academic"||!user||isGuest)return;let cancelled=false;(async()=>{try{const token=await user.getIdToken();const r=await fetch(api+"/api/student/enrollment-grievances",{headers:{Authorization:"Bearer "+token}});const d=await r.json();if(!cancelled&&r.ok)setCorrectionRows(Array.isArray(d.grievances)?d.grievances:[]);}catch{/* Preserve the request form if history is unavailable. */}})();return()=>{cancelled=true;};},[active,user?.uid,isGuest,api]);
  useEffect(()=>{if(active!=="feedback"||!user||isGuest)return;let cancelled=false;(async()=>{try{const token=await user.getIdToken();const r=await fetch(api+"/api/student/syllabus-feedback",{headers:{Authorization:"Bearer "+token}});const d=await r.json();if(!cancelled&&r.ok)setFeedbackRows(Array.isArray(d.feedback)?d.feedback:[]);}catch{/* The form remains usable if history is temporarily unavailable. */}})();return()=>{cancelled=true;};},[active,user?.uid,isGuest,api]);
  const themeLabel=themeMode==="system"?"System":themeMode==="dark"?"Dark":"Light";
  const notificationCount=Object.values(notifications.events).filter(Boolean).length;
  const selectedSoundPack=soundPacks.find(p=>p.id===sound.pack)?.name||"Classic";
  const profileComplete=profileRows.filter(([,v])=>v!=="Not available").length;
  const correctionCategories:Record<string,string>={name:"OTHER",enrollment:"INVALID_ENROLLMENT",institute:"OTHER",programme:"WRONG_PROGRAMME",branch:"WRONG_BRANCH",admission:"WRONG_ADMISSION_MODE",scheme:"WRONG_SCHEME",year:"OTHER",semester:"WRONG_SEMESTER"};
  async function submitCorrection(e:FormEvent) {
    e.preventDefault();if(!user||isGuest||!profile.institutionId){setCorrectionMessage("Sign in with a completed academic profile to submit a correction request.");return;}
    if(correctionValue.trim().length<2||correctionReason.trim().length<10){setCorrectionMessage("Enter the corrected value and explain the issue in at least 10 characters.");return;}
    setCorrectionBusy(true);setCorrectionMessage("");
    try{const token=await user.getIdToken();const r=await fetch(api+"/api/student/enrollment-grievances",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({institutionId:profile.institutionId,enrollmentNumber:profile.enrollment,category:correctionCategories[correctionField]||"OTHER",description:"ACADEMIC PROFILE CORRECTION REQUEST\nField: "+correctionField+"\nCurrent value: "+(profileRows.find(([k])=>k.toLowerCase().replace(/[^a-z]/g,"").includes(correctionField))?.[1]||"Not available")+"\nRequested value: "+correctionValue.trim()+"\nReason: "+correctionReason.trim()})});const d=await r.json();if(!r.ok)throw new Error(d.message||"Unable to submit request.");setCorrectionValue("");setCorrectionReason("");setCorrectionMessage("Correction request submitted. The Super Admin team can review it in the academic identity grievance inbox.");setCorrectionRows(rows=>[d.grievance,...rows]);}catch(err){setCorrectionMessage(err instanceof Error?err.message:"Unable to submit correction request.");}finally{setCorrectionBusy(false);}
  }
  async function submitFeedback(e:FormEvent) {
    e.preventDefault();if(!user||isGuest){setFeedbackNotice("Sign in to send feedback to the Gradly team.");return;}
    if(feedbackTitle.trim().length<4||feedbackMessage.trim().length<10){setFeedbackNotice("Add a clear title and at least 10 characters of detail.");return;}
    setFeedbackBusy(true);setFeedbackNotice("");
    try{const token=await user.getIdToken();const r=await fetch(api+"/api/student/syllabus-feedback",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({requestType:"OTHER",subjectName:feedbackTitle.trim(),message:"["+feedbackType+"] ["+feedbackCategory+"] "+feedbackTitle.trim()+"\n\n"+feedbackMessage.trim()})});const d=await r.json();if(!r.ok)throw new Error(d.message||"Unable to submit feedback.");setFeedbackTitle("");setFeedbackMessage("");setFeedbackNotice("Feedback submitted successfully. Reference #"+(d.feedback?.id||"created")+". It has been forwarded to the Gradly review queue.");setFeedbackRows(rows=>[d.feedback,...rows]);}catch(err){setFeedbackNotice(err instanceof Error?err.message:"Unable to submit feedback.");}finally{setFeedbackBusy(false);}
  }
  async function requestPush() {
    if(!("Notification" in window)){setPermission("unsupported");return;}
    const result=await Notification.requestPermission();setPermission(result);setNotifications(n=>({...n,push:result==="granted"}));saveLocal("gradly_notification_preferences",{...notifications,push:result==="granted"});
  }
  async function resetPassword() {
    if(!user?.email){setPasswordNotice("No email address is linked to this account.");return;}
    try{await sendPasswordResetEmail(auth,user.email);setPasswordNotice("Password reset email sent to "+user.email+".");}catch(err){setPasswordNotice(err instanceof Error?err.message:"Unable to send password reset email.");}
  }
  const overview=<><div className="gsc-welcome"><div><span className="gsc-eyebrow">YOUR WORKSPACE</span><h1>Settings</h1><p>Make Gradly work the way you do.</p></div><div className="gsc-avatar">⚙</div></div><div className="gsc-overview-grid">{sections.map(s=><button className="gsc-section-tile" key={s.id} onClick={()=>setActive(s.id)}><span className="gsc-tile-icon">{s.icon}</span><span className="gsc-tile-copy"><strong>{s.title}</strong><small>{s.description}</small></span><span className="gsc-arrow">›</span></button>)}</div><div className="gsc-overview-foot"><span>◉ {themeLabel} theme</span><span>♫ {selectedSoundPack} sounds</span><span>♧ {notificationCount} notification categories enabled</span><small>{saved}</small></div></>;
  return <main className="gsc-shell">
    {active==="overview"?overview:<>
      <div className="gsc-page-head"><button className="gsc-back" onClick={()=>setActive("overview")}>← Settings</button><span className="gsc-eyebrow">{currentSection?.title.toUpperCase()}</span><h1>{currentSection?.title}</h1><p>{currentSection?.description}</p></div>
      {active==="academic"&&<>
        <SettingCard title="Verified academic identity" description="These details are generated from your registered academic profile and cannot be edited directly.">
          <div className="gsc-identity-grid">{profileRows.map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
          <div className="gsc-verified">✓ Academic identity is protected</div>
        </SettingCard>
        <SettingCard title="Request an academic correction" description="If any detail is incorrect, submit a request with the corrected value and supporting explanation.">
          {isGuest?<p className="gsc-note">Sign in and complete your academic profile to request a correction.</p>:<form className="gsc-form" onSubmit={submitCorrection}><label>Information to correct<select value={correctionField} onChange={e=>setCorrectionField(e.target.value)}>{[["name","Student name"],["enrollment","Enrollment number"],["institute","Institute"],["programme","Programme"],["branch","Branch"],["admission","Admission type"],["scheme","Academic scheme"],["year","Admission year"],["semester","Current semester"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Correct information<input value={correctionValue} onChange={e=>setCorrectionValue(e.target.value)} required maxLength={180} placeholder="Enter the correct value"/></label><label>Reason for correction<textarea value={correctionReason} onChange={e=>setCorrectionReason(e.target.value)} required minLength={10} maxLength={2000} rows={4} placeholder="Explain what is incorrect and why this correction is needed."/></label><button className="gsc-primary" disabled={correctionBusy}>{correctionBusy?"Submitting…":"Submit correction request →"}</button>{correctionMessage&&<p className="gsc-note" role="status">{correctionMessage}</p>}</form>}
        </SettingCard>
        <SettingCard title="My correction requests" description="Track the review status of your submitted academic identity requests.">{correctionRows.length?<div className="gsc-request-list">{correctionRows.map(row=><article key={String(row.id)}><div><strong>{String(row.category||"Academic correction").replaceAll("_"," ")}</strong><small>{row.createdAt?new Date(String(row.createdAt)).toLocaleString():"Recently submitted"}</small><p>{String(row.description||"").slice(0,260)}</p>{row.adminNote&&<p className="gsc-note">Team response: {String(row.adminNote)}</p>}</div><span className={"gsc-status "+String(row.status||"PENDING").toLowerCase()}>{String(row.status||"PENDING").replaceAll("_"," ")}</span></article>)}</div>:<p className="gsc-empty">No correction requests yet.</p>}</SettingCard>
      </>}
      {active==="appearance"&&<>
        <SettingCard title="Choose your theme" description="Use Gradly in the lighting that suits you."><div className="gsc-choice-grid">{(["light","dark","system"] as const).map(v=><button key={v} className={"gsc-choice "+(themeMode===v?"selected":"")} onClick={()=>{setThemeMode(v);localStorage.setItem("gradly_theme",v);}}><strong>{v==="system"?"◐ Device":v==="dark"?"☾ Dark":"☀ Light"}</strong><small>{v==="system"?"Follow your device":v==="dark"?"Low-light interface":"Bright interface"}</small>{themeMode===v&&<b>✓ Selected</b>}</button>)}</div></SettingCard>
        <SettingCard title="Accent colour" description="Choose a coordinated highlight colour for Gradly."><div className="gsc-swatches">{[{id:"blue",c:"#3977e8"},{id:"violet",c:"#8062df"},{id:"emerald",c:"#159b78"},{id:"rose",c:"#dc6485"},{id:"amber",c:"#c58a28"},{id:"cyan",c:"#159bb8"}].map(x=><button key={x.id} title={x.id} aria-label={x.id+" accent"} className={accent===x.id?"selected":""} style={{"--swatch":x.c} as CSSProperties} onClick={()=>{setAccent(x.id);localStorage.setItem("gradly_accent",x.id);}}>{accent===x.id?"✓":""}</button>)}</div></SettingCard>
        <SettingCard title="Typography & density"><div className="gsc-form two"><label>Font family<select value={fontFamily} onChange={e=>{setFontFamily(e.target.value);localStorage.setItem("gradly_font_family",e.target.value);}}>{["DM Sans","Manrope","Inter","Arial","Georgia","Verdana"].map(v=><option key={v}>{v}</option>)}</select></label><label>Interface density<select value={density} onChange={e=>{setDensity(e.target.value);localStorage.setItem("gradly_density",e.target.value);}}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label></div><label className="gsc-range">Text size · {textSize}px<input type="range" min="12" max="20" value={textSize} onChange={e=>{setTextSize(Number(e.target.value));localStorage.setItem("gradly_text_size",e.target.value);}}/></label><p className="gsc-type-preview" style={{fontFamily,fontSize:textSize}}>Academic progress, made clearer. <strong>Gradly helps you plan your next step.</strong></p></SettingCard>
        <SettingCard title="Dashboard personalisation" description="Choose which summary cards appear on your overview.">{Object.entries({metrics:"Academic summary metrics",performance:"Performance chart and degree progress",toolkit:"Academic tools and shortcuts",records:"Recently saved records",identity:"Academic identity card",support:"Support callout"}).map(([id,label])=><Toggle key={id} label={label} checked={widgets[id]!==false} onChange={v=>{const next={...widgets,[id]:v};setWidgets(next);saveLocal("gradly_dashboard_widgets",next);}}/>)}<label className="gsc-form">Default page after login<select value={landing} onChange={e=>{setLanding(e.target.value);localStorage.setItem("gradly_default_landing",e.target.value);if(user?.uid)localStorage.removeItem("gradly_user_last_section_"+user.uid);}}><option value="home">Overview</option><option value="sgpa">SGPA calculator</option><option value="cgpa">CGPA calculator</option></select></label><Toggle label="Reduce animations" description="Minimise non-essential interface motion." checked={reducedMotion} onChange={v=>{setReducedMotion(v);localStorage.setItem("gradly_reduced_motion",String(v));}}/></SettingCard>
      </>}
      {active==="sound"&&<>
        <SettingCard title="Sound controls" description="Control all optional interface audio."><Toggle label="Enable Gradly sounds" description="Master switch for all interface sound effects." checked={sound.enabled} onChange={v=>{const n={...sound,enabled:v};setSound(n);saveLocal("gradly_sound_preferences",n);}}/><label className="gsc-range">Master volume · {sound.volume}%<input type="range" min="0" max="100" value={sound.volume} onChange={e=>{const n={...sound,volume:Number(e.target.value)};setSound(n);saveLocal("gradly_sound_preferences",n);}}/></label><Toggle label="Haptic feedback" description="Vibration feedback on supported mobile browsers and devices." checked={sound.haptics} onChange={v=>{const n={...sound,haptics:v};setSound(n);saveLocal("gradly_sound_preferences",n);}}/></SettingCard>
        <SettingCard title="Sound packs" description="Preview a sound style and apply it across Gradly."><div className="gsc-sound-packs">{soundPacks.map(p=><article key={p.id} className={sound.pack===p.id?"selected":""}><div><strong>{p.name}</strong><small>{p.copy}</small></div><button className="gsc-secondary" type="button" onClick={()=>playTone("notification",p.id,sound.volume)}>▶ Preview</button><button className={sound.pack===p.id?"gsc-applied":"gsc-secondary"} type="button" onClick={()=>{const n={...sound,pack:p.id,assignments:{}};setSound(n);saveLocal("gradly_sound_preferences",n);}}>{sound.pack===p.id?"Applied":"Apply"}</button></article>)}</div></SettingCard>
        <SettingCard title="Custom sound assignments" description="Choose a different effect for each event, or keep the selected pack's default sound.">{soundEvents.map(ev=><div className="gsc-sound-event" key={ev.id}><div><strong>{ev.name}</strong><small>{ev.description}</small></div><select value={sound.assignments[ev.id]||"pack"} onChange={e=>{const n={...sound,assignments:{...sound.assignments,[ev.id]:e.target.value}};setSound(n);saveLocal("gradly_sound_preferences",n);}}><option value="pack">Use {selectedSoundPack}</option>{soundPacks.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select><button className="gsc-icon-button" aria-label={"Preview "+ev.name} type="button" onClick={()=>playTone(ev.id,sound.assignments[ev.id]&&sound.assignments[ev.id]!=="pack"?sound.assignments[ev.id]:sound.pack,sound.volume)}>▶</button></div>)}</SettingCard>
      </>}
      {active==="notifications"&&<>
        <SettingCard title="Notification preferences" description="Choose which updates Gradly should surface."><Toggle label="Enable notifications" description="Master control for Gradly reminders and alerts." checked={notifications.enabled} onChange={v=>{const n={...notifications,enabled:v};setNotifications(n);saveLocal("gradly_notification_preferences",n);}}/>{eventFrequencies.map(ev=><Toggle key={ev.id} label={ev.label} description={ev.detail} checked={notifications.events[ev.id]!==false} onChange={v=>{const n={...notifications,events:{...notifications.events,[ev.id]:v}};setNotifications(n);saveLocal("gradly_notification_preferences",n);}}/>)}</SettingCard>
        <SettingCard title="Reminder schedule"><label className="gsc-form">Remind me<select value={notifications.leadTime} onChange={e=>{const n={...notifications,leadTime:e.target.value};setNotifications(n);saveLocal("gradly_notification_preferences",n);}}><option value="1day">1 day before</option><option value="3hours">3 hours before</option><option value="30minutes">30 minutes before</option><option value="ontime">At event time</option></select></label><Toggle label="Quiet hours" description="Suppress optional alerts during your chosen sleep or study time." checked={notifications.quiet} onChange={v=>{const n={...notifications,quiet:v};setNotifications(n);saveLocal("gradly_notification_preferences",n);}}/><div className="gsc-form two"><label>Quiet hours start<input type="time" value={notifications.quietStart} onChange={e=>{const n={...notifications,quietStart:e.target.value};setNotifications(n);saveLocal("gradly_notification_preferences",n);}}/></label><label>Quiet hours end<input type="time" value={notifications.quietEnd} onChange={e=>{const n={...notifications,quietEnd:e.target.value};setNotifications(n);saveLocal("gradly_notification_preferences",n);}}/></label></div></SettingCard>
        <SettingCard title="Browser notifications" description="Browser permission is required before Gradly can show system notifications."><div className="gsc-push-row"><span><strong>Permission: {permission}</strong><small>{permission==="granted"?"This browser has granted notification permission.":permission==="denied"?"Permission is blocked in browser settings.":permission==="unsupported"?"This browser does not support notifications.":"Allow notifications from this browser."}</small></span><button className="gsc-secondary" type="button" disabled={permission==="unsupported"||permission==="denied"} onClick={()=>void requestPush()}>{permission==="granted"?"Enabled":"Enable browser alerts"}</button></div><p className="gsc-note">Reminder preferences are saved on this device. Scheduled push delivery requires a future server push-notification service; this page does not claim to send alerts while Gradly is closed.</p></SettingCard>
      </>}
      {active==="account"&&<>
        <SettingCard title="Account information" description="Your Gradly sign-in identity."><div className="gsc-identity-grid"><div><small>Display name</small><strong>{user?.displayName||"Student"}</strong></div><div><small>Registered email</small><strong>{user?.email||"Not available"}</strong></div><div><small>Authentication</small><strong>{user?.providerData?.map?.((p: {providerId?:string})=>p.providerId).join(", ")||"Firebase Authentication"}</strong></div><div><small>Email verification</small><strong>{user?.emailVerified?"Verified":"Not verified"}</strong></div></div></SettingCard>
        <SettingCard title="Password & sign-in security" description="Password reset is delivered through your registered authentication email."><button className="gsc-secondary" type="button" onClick={()=>void resetPassword()}>Send password reset email</button>{passwordNotice&&<p className="gsc-note" role="status">{passwordNotice}</p>}<p className="gsc-note">Active-session management and sign-out-from-other-devices are not exposed by the current authentication API, so no unsupported controls are shown.</p></SettingCard>
        <SettingCard title="Privacy & account lifecycle"><div className="gsc-link-row"><span><strong>Privacy policy</strong><small>Review how Gradly handles account information.</small></span><a href="/privacy" target="_blank" rel="noreferrer">Open ↗</a></div><div className="gsc-link-row"><span><strong>Terms of service</strong><small>Review platform terms and usage guidelines.</small></span><a href="/terms" target="_blank" rel="noreferrer">Open ↗</a></div><div className="gsc-danger-zone"><strong>Delete Gradly account</strong><p>Deletion removes your student account and associated records according to the platform's retention and audit requirements.</p><button type="button" className="gsc-danger" disabled={deletingAccount||isGuest} onClick={()=>void onDeleteAccount()}>{deletingAccount?"Deleting account…":"Request account deletion"}</button></div></SettingCard>
      </>}
      {active==="feedback"&&<>
        <SettingCard title="Send feedback to Gradly" description="Report a bug, suggest a feature or share general feedback."><form className="gsc-form" onSubmit={submitFeedback}><label>Submission type<select value={feedbackType} onChange={e=>setFeedbackType(e.target.value)}><option value="BUG">Report a bug</option><option value="FEATURE">Suggest a feature</option><option value="GENERAL">General feedback</option></select></label><label>Category<select value={feedbackCategory} onChange={e=>setFeedbackCategory(e.target.value)}>{["OTHER","SGPA","CGPA","CALENDAR","PROFILE","LOGIN","APPEARANCE","SOUND","NOTIFICATIONS","PERFORMANCE"].map(v=><option key={v} value={v}>{v.replaceAll("_"," ")}</option>)}</select></label><label>Title<input required minLength={4} maxLength={180} value={feedbackTitle} onChange={e=>setFeedbackTitle(e.target.value)} placeholder="Summarise your feedback"/></label><label>Details<textarea required minLength={10} maxLength={3000} rows={5} value={feedbackMessage} onChange={e=>setFeedbackMessage(e.target.value)} placeholder="Tell us what happened, what you expected, or how we can improve."/></label><button className="gsc-primary" disabled={feedbackBusy}>{feedbackBusy?"Sending…":"Submit to Gradly team →"}</button>{feedbackNotice&&<p className="gsc-note" role="status">{feedbackNotice}</p>}</form></SettingCard>
        <SettingCard title="Before submitting"><p className="gsc-note">Do not include passwords, verification codes, private tokens or sensitive personal information. Device and browser details may be included in a future diagnostic enhancement.</p></SettingCard><SettingCard title="My reports" description="Track feedback sent from this Gradly account.">{feedbackRows.length?<div className="gsc-request-list">{feedbackRows.map(row=><article key={String(row.id)}><div><strong>{String(row.subjectName||"Student feedback")}</strong><small>{row.createdAt?new Date(String(row.createdAt)).toLocaleString():"Recently submitted"}</small><p>{String(row.message||"").slice(0,300)}</p>{row.adminReviewNote&&<p className="gsc-note">Team response: {String(row.adminReviewNote)}</p>}</div><span className={"gsc-status "+String(row.status||"PENDING").toLowerCase()}>{String(row.status||"PENDING").replaceAll("_"," ")}</span></article>)}</div>:<p className="gsc-empty">No feedback submissions yet.</p>}</SettingCard>
      </>}
      {active==="help"&&<>
        <SettingCard title="Help centre" description="Quick answers to common Gradly questions.">{[{id:"sgpa",q:"How is SGPA calculated?",a:"SGPA is calculated from the credit-weighted grade points of the courses in the selected semester. Check course credits and grades before saving."},{id:"cgpa",q:"How is CGPA calculated?",a:"CGPA uses your saved semester academic records and their credits. Ensure your saved semester entries are accurate."},{id:"profile",q:"Why can't I edit my academic profile?",a:"Your academic identity is derived from verified enrollment and curriculum information. Submit a correction request if a detail is incorrect."},{id:"sound",q:"Why do sound previews need a click?",a:"Browsers require a user interaction before audio can play. Use the preview controls in Sound & Vibration."},{id:"notifications",q:"Will reminders arrive when Gradly is closed?",a:"Local preferences are available now. Background delivery while the browser is closed requires server push infrastructure and is not represented as active yet."}].map(f=><article className="gsc-faq" key={f.id}><button onClick={()=>setFaqOpen(faqOpen===f.id?"":f.id)}><strong>{f.q}</strong><span>{faqOpen===f.id?"−":"+"}</span></button>{faqOpen===f.id&&<p>{f.a}</p>}</article>)}</SettingCard>
        <SettingCard title="About Gradly"><div className="gsc-about"><div className="gsc-brand-mark">G</div><div><strong>Gradly · Student Platform</strong><small>Academic management and student performance analytics</small></div></div><div className="gsc-link-row"><span><strong>Application</strong><small>Gradly V2</small></span><span>Student edition</span></div><div className="gsc-link-row"><span><strong>Support</strong><small>Use Report Bugs & Feedback to contact the team.</small></span><button className="gsc-text-button" onClick={()=>setActive("feedback")}>Contact team</button></div><div className="gsc-link-row"><span><strong>System status</strong><small>Live service status is not yet connected.</small></span><span className="gsc-status pending">Not connected</span></div></SettingCard>
      </>}
      <div className="gsc-save-state">✓ {saved}</div>
    </>}
    <div className="gsc-signout"><div><strong>Sign Out</strong><small>End your current Gradly session on this device.</small></div><button type="button" onClick={()=>{if(window.confirm("Sign out of your Gradly account on this device?"))void signOut();}}>Sign out →</button></div>
  </main>;
}
