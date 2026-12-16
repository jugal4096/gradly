import { useMemo, useState } from "react";
import "./EventsHolidaysCalendar.css";

type Category = "academic" | "exam" | "holiday" | "publicHoliday";
type Audience = "SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" | "FY UG / M.Tech-II / MCA-II" | "All cohorts";
type CalendarEvent = { id: string; title: string; start: string; end?: string; category: Category; audience: Audience; detail?: string };

const EVENTS: CalendarEvent[] = [
  { id:"classes", title:"Instruction starts · Semester II", start:"2027-01-01", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV", detail:"Display of class timetables, issue of timetables to faculty and lab assistants, course plans and introduction of outcome-based curriculum." },
  { id:"classes-fy", title:"Instruction starts · Semester II", start:"2027-01-20", category:"academic", audience:"FY UG / M.Tech-II / MCA-II" },
  { id:"attendance-1", title:"First attendance review", start:"2027-01-30", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV", detail:"Attendance to be displayed on departmental notice boards and institute website; defaulters' names conveyed to parents/guardians." },
  { id:"feedback-1", title:"Students’ online feedback & Academic Review I", start:"2027-01-31", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" },
  { id:"test-1", title:"Class Test I · including OE/HSS/Minor/Improvement", start:"2027-02-06", end:"2027-02-09", category:"exam", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV", detail:"Two papers daily. The schedule includes Sunday, 7 February." },
  { id:"test-1-fy", title:"Class Test I · including OE/HSS/Minor/Improvement", start:"2027-02-12", end:"2027-02-14", category:"exam", audience:"FY UG / M.Tech-II / MCA-II", detail:"The schedule includes Sunday, 14 February." },
  { id:"test-1-marks", title:"Submit Class Test I marks to CoE", start:"2027-02-12", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" },
  { id:"test-1-marks-fy", title:"Submit Class Test I marks to CoE", start:"2027-02-20", category:"academic", audience:"FY UG / M.Tech-II / MCA-II" },
  { id:"midterm", title:"Mid-term evaluation · Seminar / Project / Dissertation / Internship", start:"2027-02-12", category:"academic", audience:"All cohorts" },
  { id:"attendance-2", title:"Second attendance review", start:"2027-03-05", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV", detail:"Attendance to be displayed and defaulters' names conveyed to parents/guardians." },
  { id:"attendance-2-fy", title:"Second attendance review", start:"2027-03-20", category:"academic", audience:"FY UG / M.Tech-II / MCA-II" },
  { id:"test-2", title:"Class Test II · including OE/HSS/Minor/Improvement", start:"2027-03-17", end:"2027-03-19", category:"exam", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" },
  { id:"test-2-fy", title:"Class Test II · including OE/HSS/Minor/Improvement", start:"2027-03-20", end:"2027-03-22", category:"exam", audience:"FY UG / M.Tech-II / MCA-II", detail:"The schedule includes Sunday, 21 March." },
  { id:"test-2-marks", title:"Submit Class Test II marks to CoE", start:"2027-03-24", category:"academic", audience:"All cohorts" },
  { id:"detention", title:"Provisional detention list", start:"2027-03-20", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" },
  { id:"detention-fy", title:"Provisional detention list", start:"2027-03-25", category:"academic", audience:"FY UG / M.Tech-II / MCA-II" },
  { id:"feedback-2", title:"Students’ online feedback", start:"2027-03-25", category:"academic", audience:"All cohorts" },
  { id:"registration", title:"Registration of courses for next semester", start:"2027-03-30", category:"academic", audience:"All cohorts", detail:"Course registration closes within 10 days from the start of term. Courses cannot be changed after the 10-day window." },
  { id:"last-instruction", title:"Last date of instruction", start:"2027-03-30", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" },
  { id:"last-instruction-fy", title:"Last date of instruction", start:"2027-04-09", category:"academic", audience:"FY UG / M.Tech-II / MCA-II" },
  { id:"department-review", title:"Academic & departmental feedback review", start:"2027-03-30", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" },
  { id:"department-review-fy", title:"Academic & departmental feedback review", start:"2027-04-04", category:"academic", audience:"FY UG / M.Tech-II / MCA-II" },
  { id:"term-end", title:"Final detention & term end", start:"2027-03-30", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" },
  { id:"term-end-fy", title:"Final detention & term end", start:"2027-04-09", category:"academic", audience:"FY UG / M.Tech-II / MCA-II" },
  { id:"marks-term", title:"Submit Test, Term Work / TA marks to CoE", start:"2027-04-02", category:"academic", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" },
  { id:"marks-term-fy", title:"Submit Test, Term Work / TA marks to CoE", start:"2027-04-04", category:"academic", audience:"FY UG / M.Tech-II / MCA-II" },
  { id:"practical", title:"Practical / Viva-voce examinations", start:"2027-03-31", end:"2027-04-04", category:"exam", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV", detail:"The schedule includes Sunday, 4 April." },
  { id:"practical-fy", title:"Practical / Viva-voce examinations", start:"2027-04-05", end:"2027-04-07", category:"exam", audience:"FY UG / M.Tech-II / MCA-II" },
  { id:"ese", title:"End Semester Examination · Theory", start:"2027-04-05", end:"2027-04-20", category:"exam", audience:"SY / TY / B.Tech UG / M.Tech-IV / MCA-IV", detail:"The schedule includes Sundays, 11 and 18 April." },
  { id:"ese-fy", title:"End Semester Examination · Theory", start:"2027-04-10", end:"2027-04-20", category:"exam", audience:"FY UG / M.Tech-II / MCA-II", detail:"The schedule includes Sundays, 11 and 18 April." },
  { id:"open-house", title:"Open House", start:"2027-04-25", category:"academic", audience:"All cohorts" },
  { id:"result", title:"Result declaration", start:"2027-04-30", category:"academic", audience:"All cohorts" },
  { id:"re-ese", title:"Re-End Semester Examination · Theory & Practical", start:"2027-05-25", end:"2027-06-04", category:"exam", audience:"All cohorts", detail:"The schedule includes Sunday, 30 May." },
  { id:"re-open-house", title:"Re-End Semester Open House", start:"2027-06-08", category:"academic", audience:"All cohorts" },
  { id:"re-result", title:"Result declaration after Open House", start:"2027-06-15", category:"academic", audience:"All cohorts" },
  { id:"vacation", title:"Student vacation period", start:"2027-04-20", end:"2027-06-30", category:"holiday", audience:"All cohorts", detail:"Student vacation period as specified in the GECA academic schedule." },
  { id:"next-semester", title:"Instructions start · Next semester", start:"2027-07-01", category:"academic", audience:"All cohorts" },
  { id:"gov-republic", title:"Republic Day", start:"2027-01-26", category:"publicHoliday", audience:"All cohorts", detail:"2027 Central Government offices (Pune circular) reference; confirm GECA closure." },
  { id:"gov-eid-fitr", title:"Id-ul-Fitr (Ramzan Id)", start:"2027-03-10", category:"publicHoliday", audience:"All cohorts", detail:"Central Government offices reference; subject to moon sighting and applicable notification." },
  { id:"gov-holi", title:"Holi (Dhulivandan)", start:"2027-03-23", category:"publicHoliday", audience:"All cohorts", detail:"Central Government offices (Pune circular) reference; verify State/GECA order." },
  { id:"gov-good-friday", title:"Good Friday", start:"2027-03-26", category:"publicHoliday", audience:"All cohorts", detail:"Central Government offices (Pune circular) reference; verify State/GECA order." },
  { id:"gov-gudi-padwa", title:"Gudi Padwa", start:"2027-04-07", category:"publicHoliday", audience:"All cohorts", detail:"Central Government offices (Pune circular) reference; verify State/GECA order." },
  { id:"gov-mahavir", title:"Mahavir Jayanti", start:"2027-04-19", category:"publicHoliday", audience:"All cohorts", detail:"Central Government offices (Pune circular) reference; verify State/GECA order." },
  { id:"gov-bakri-eid", title:"Id-ul-Zuha (Bakri Id)", start:"2027-05-17", category:"publicHoliday", audience:"All cohorts", detail:"Central Government offices reference; subject to moon sighting and applicable notification." },
  { id:"gov-buddha", title:"Buddha Purnima", start:"2027-05-20", category:"publicHoliday", audience:"All cohorts", detail:"Central Government offices (Pune circular) reference; verify State/GECA order." },
  { id:"gov-muharram", title:"Muharram", start:"2027-06-16", category:"publicHoliday", audience:"All cohorts", detail:"Central Government offices reference; subject to moon sighting and applicable notification." },
  { id:"gov-independence-milad", title:"Independence Day · Id-e-Milad", start:"2027-08-15", category:"publicHoliday", audience:"All cohorts", detail:"Both occasions fall on this date in the 2027 Central Government offices list." },
  { id:"gov-janmashtami", title:"Janmashtami", start:"2027-08-25", category:"publicHoliday", audience:"All cohorts" },
  { id:"gov-gandhi", title:"Mahatma Gandhi’s Birthday", start:"2027-10-02", category:"publicHoliday", audience:"All cohorts" },
  { id:"gov-dussehra", title:"Dussehra (Vijayadashami)", start:"2027-10-09", category:"publicHoliday", audience:"All cohorts" },
  { id:"gov-diwali", title:"Diwali (Deepavali)", start:"2027-10-29", category:"publicHoliday", audience:"All cohorts" },
  { id:"gov-gurunanak", title:"Guru Nanak’s Birthday", start:"2027-11-14", category:"publicHoliday", audience:"All cohorts" },
  { id:"gov-christmas", title:"Christmas Day", start:"2027-12-25", category:"publicHoliday", audience:"All cohorts" },
];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FILTERS: { id: Category; label: string; color: string }[] = [
  { id: "academic", label: "Academic", color: "academic" },
  { id: "exam", label: "Examinations", color: "exam" },
  { id: "holiday", label: "Student vacation", color: "holiday" },
  { id: "publicHoliday", label: "Public holidays · Central Govt reference", color: "publicHoliday" },
];
const dateKey = (day: number, month: number) => `2027-${String(month + 1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
const formatDate = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day:"numeric", month:"short" });
const eventDateLabel = (event: CalendarEvent) => event.end ? `${formatDate(event.start)} – ${formatDate(event.end)}` : formatDate(event.start);

export default function EventsHolidaysCalendar() {
  const [month, setMonth] = useState(0);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [view, setView] = useState<"month" | "agenda">("month");
  const [audience, setAudience] = useState<"all" | "upper" | "first">("all");
  const year = 2027;
  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const visibleEvents = useMemo(() => EVENTS.filter(e => audience === "all" || (audience === "upper" ? e.audience === "SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" || e.audience === "All cohorts" : e.audience === "FY UG / M.Tech-II / MCA-II" || e.audience === "All cohorts")), [audience]);
  const cells = useMemo(() => [...Array(firstOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)], [firstOffset, daysInMonth]);
  const eventsOnDay = (day: number) => visibleEvents.filter(e => e.start <= dateKey(day, month) && (e.end || e.start) >= dateKey(day, month));
  const selectedEvents = selectedDay ? eventsOnDay(selectedDay) : [];
  const monthStart = dateKey(1, month);
  const monthEnd = dateKey(daysInMonth, month);
  const monthEvents = visibleEvents.filter(e => e.start <= monthEnd && (e.end || e.start) >= monthStart);
  const changeMonth = (direction: number) => { setMonth(current => Math.max(0, Math.min(11, current + direction))); setSelectedDay(null); };

  return <section className="eh-page">
    <header className="eh-hero">
      <div className="eh-hero-copy">
        <div className="eh-eyebrow"><span className="eh-live-dot" /> GECA · ACADEMIC + PUBLIC HOLIDAY CALENDAR <i>2027</i></div>
        <h1>Make room for<br /><em>what matters.</em></h1>
        <p>GECA academic milestones alongside published public-holiday dates. Holidays are colour-coded red, with their issuing authority and confirmation status identified.</p>
        <div className="eh-hero-meta"><span><b>EVEN SEMESTER</b> · JAN—JUN 2027</span><span className="eh-pending-pill">OFFICIAL SCHEDULE ADDED</span></div>
      </div>
      <div className="eh-orbit-art" aria-hidden="true"><div className="eh-orbit eh-orbit-one" /><div className="eh-orbit eh-orbit-two" /><div className="eh-orbit-core"><span>G</span><i>✦</i></div><small>PLAN · PREPARE · PROGRESS</small></div>
      <div className="eh-hero-index">01 <span>SEMESTER<br />OVERVIEW</span></div>
    </header>

    <div className="eh-status-banner">
      <span className="eh-status-icon">✓</span>
      <div><strong>Based on GECA’s official Even Semester Academic Schedule 2026–27</strong><p>Public holidays are shown from the 2027 Central Government offices (Pune circular) as a reference only. Maharashtra State and Chhatrapati Sambhajinagar local closure orders are not yet verified for 2027; check institute/district notices before treating a date as a GECA holiday.</p></div>
      <span className="eh-status-tag">SOURCE VERIFIED</span>
    </div>

    <div className="eh-stat-grid">
      <article><span>ACADEMIC MILESTONES</span><strong>{visibleEvents.filter(e=>e.category==="academic").length}</strong><small>Published schedule entries</small></article>
      <article><span>EXAMINATION WINDOWS</span><strong>{visibleEvents.filter(e=>e.category==="exam").length}</strong><small>Class tests, practicals & ESE</small></article>
      <article><span>PUBLIC HOLIDAY REFERENCES</span><strong>16</strong><small>Central Govt · Pune circular · 2027</small></article>
      <article><span>SEMESTER RESUMES</span><strong>01 JUL</strong><small>Next semester instructions</small></article>
    </div>

    <div className="eh-section-head"><div><span>02 / YOUR CALENDAR</span><h2>Every date, in its place.</h2><p>Browse the official schedule month by month.</p></div><div className="eh-view-switch"><button className={view === "month" ? "active" : ""} onClick={() => setView("month")}>▦ Month</button><button className={view === "agenda" ? "active" : ""} onClick={() => setView("agenda")}>☷ Agenda</button></div></div>
    <div className="eh-audience-switch"><span>SHOW SCHEDULE FOR</span><button className={audience==="all"?"active":""} onClick={()=>setAudience("all")}>All cohorts</button><button className={audience==="upper"?"active":""} onClick={()=>setAudience("upper")}>SY / TY / Upper years</button><button className={audience==="first"?"active":""} onClick={()=>setAudience("first")}>FY / First year</button></div>
    <div className="eh-calendar-layout">
      <div className="eh-calendar-card">
        <div className="eh-calendar-top"><div><span>ACADEMIC YEAR 2026—27</span><h3>{MONTHS[month]} <b>{year}</b></h3></div><div className="eh-month-nav"><button onClick={() => changeMonth(-1)} disabled={month === 0} aria-label="Previous month">←</button><button onClick={() => changeMonth(1)} disabled={month === 11} aria-label="Next month">→</button></div></div>
        <div className="eh-month-progress"><i style={{ width: ((month + 1) / 6 * 100) + "%" }} /></div>
        {view === "month" ? <div className="eh-calendar-grid">
          {WEEKDAYS.map(day => <div className="eh-weekday" key={day}>{day}</div>)}
          {cells.map((day, index) => { const dayEvents = day ? eventsOnDay(day) : []; return <button key={index} disabled={!day} className={"eh-day" + (day === selectedDay ? " selected" : "") + (!day ? " blank" : "") + (dayEvents.length ? " has-events" : "") + (dayEvents.some(e=>e.category==="holiday" || e.category==="publicHoliday") ? " has-holiday" : "")} onClick={() => setSelectedDay(day)}>{day && <><span>{day}</span><i className={dayEvents.length ? "eh-day-marked" : ""} />{dayEvents.length>0&&<small>{dayEvents.length}</small>}</>}</button>; })}
        </div> : <div className="eh-agenda-list">{monthEvents.length ? monthEvents.map(event=><button key={event.id} className="eh-agenda-row" onClick={()=>{setSelectedDay(Number(event.start.slice(8,10)));setView("month");}}><span className={"eh-agenda-date eh-key-"+event.category}>{eventDateLabel(event)}</span><span><strong>{event.title}</strong><small>{event.audience}</small></span><i>→</i></button>) : <div className="eh-agenda-empty">No scheduled entries in this month.</div>}</div>}
        <div className="eh-calendar-foot"><span>MONTH {String(month + 1).padStart(2, "0")} OF 12</span><span>JANUARY — DECEMBER 2027</span></div>
      </div>
      <aside className="eh-side-panel">
        <div className="eh-side-title"><span>DATE DETAILS</span><b>{selectedDay ? String(selectedDay).padStart(2, "0") + " " + MONTHS[month].slice(0, 3).toUpperCase() : "SELECT A DATE"}</b></div>
        {selectedDay ? <div className="eh-selected-detail"><div className="eh-selected-number">{String(selectedDay).padStart(2, "0")}</div><strong>{MONTHS[month]} {selectedDay}, {year}</strong>{selectedEvents.length ? selectedEvents.map(event=><article className="eh-detail-event" key={event.id}><span className={"eh-detail-category eh-key-"+event.category}>{event.category==="exam"?"EXAMINATION":event.category==="publicHoliday"?"PUBLIC HOLIDAY":event.category==="holiday"?"STUDENT VACATION":"ACADEMIC"}</span><b>{event.title}</b><small>{event.audience}</small>{event.detail&&<p>{event.detail}</p>}</article>) : <p>No activity is listed for this date in the published academic schedule.</p>}</div> : <div className="eh-select-prompt"><span>✧</span><strong>Your day, decoded.</strong><p>Select a date to see scheduled activities and which cohort they apply to.</p></div>}
        <div className="eh-legend"><span>CALENDAR KEY</span>{FILTERS.map(item=><div key={item.id}><i className={"eh-key eh-key-"+item.color} />{item.label}</div>)}</div>
      </aside>
    </div>

    <div className="eh-local-notice"><div><span>LOCAL HOLIDAYS · CHHATRAPATI SAMBHAJINAGAR</span><strong>2027 district notification not yet verified</strong><p>The district website currently surfaces an older local-holiday notice (2023), not a 2027 order. No local date has been guessed or added. This section is ready to reflect the Divisional Commissioner / Collector notification when published.</p></div><a href="https://chhatrapatisambhajinagar.maharashtra.gov.in/en/category/news/" target="_blank" rel="noreferrer">Check district notices ↗</a></div>
  <div className="eh-bottom-grid">
      <section className="eh-upcoming-card"><div className="eh-section-mini"><span>03 / WHAT'S NEXT</span><b>UPCOMING TIMELINE</b></div><div className="eh-empty-timeline"><span>✦</span><div><strong>Key academic dates are now loaded.</strong><p>Use Agenda view to scan each month’s milestones, class tests, practicals, theory examinations, result dates and vacation period.</p></div></div><div className="eh-important-notes"><strong>IMPORTANT ATTENDANCE NOTE</strong><p>The GECA schedule states that attendance is mandatory from the beginning of the semester. Students with less than 75% attendance will not be allowed to attend ISE-I / ISE-II or the End Semester Examination.</p><p>Departments are responsible for completing 90 days of academic activity within the specified term period.</p></div></section>
      <section className="eh-source-card"><span>04 / TRUSTED SOURCE</span><strong>GECA Academic Schedule · Even Semester 2026–27</strong><p>Academic dates: GECA-issued schedule, pages 1–3. Public holidays: Central Government offices (Pune circular), 2027 circular. This is a reference list, not a Maharashtra State or GECA closure order.</p><a href="https://geca.ac.in/" target="_blank" rel="noreferrer">Visit GECA website ↗</a><a href="https://www.passportindia.gov.in/AppOnlineProject/pdf/CIRCULAR_RPO_PUNE.pdf" target="_blank" rel="noreferrer">View 2027 Central Government holiday circular ↗</a><a href="https://finance.maharashtra.gov.in/en/notice/maharashtra-holidays/" target="_blank" rel="noreferrer">Maharashtra Finance Department holiday notices ↗</a><small>Government College of Engineering, Chhatrapati Sambhajinagar</small></section>
    </div>
    <footer className="eh-footnote">GRADLY LIVE CALENDAR <span>·</span> 2027 <span>·</span> GECA ACADEMIC SCHEDULE + GOVERNMENT HOLIDAY REFERENCES</footer>
  </section>;
}
