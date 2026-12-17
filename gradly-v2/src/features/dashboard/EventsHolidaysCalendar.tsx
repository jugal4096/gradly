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
const CATEGORY_META: Record<Category, { label: string; short: string }> = {
  academic: { label: "Academic", short: "ACADEMIC" },
  exam: { label: "Examinations", short: "EXAM" },
  holiday: { label: "Student vacation", short: "VACATION" },
  publicHoliday: { label: "Public holidays", short: "HOLIDAY" },
};
const dateKey = (day: number, month: number) => "2027-" + String(month + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
const formatDate = (iso: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-IN", options);
const eventDateLabel = (event: CalendarEvent) => event.end
  ? formatDate(event.start) + " – " + formatDate(event.end)
  : formatDate(event.start);
const categoryClass = (category: Category) => "eh-cat-" + category;

export default function EventsHolidaysCalendar() {
  const [month, setMonth] = useState(0);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [view, setView] = useState<"month" | "agenda">("month");
  const [audience, setAudience] = useState<"all" | "upper" | "first">("all");
  const [activeCategories, setActiveCategories] = useState<Category[]>(["academic", "exam", "holiday", "publicHoliday"]);
  const [search, setSearch] = useState("");
  const year = 2027;
  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const visibleEvents = useMemo(() => EVENTS.filter(event => {
    const cohortMatch = audience === "all" || (audience === "upper"
      ? event.audience === "SY / TY / B.Tech UG / M.Tech-IV / MCA-IV" || event.audience === "All cohorts"
      : event.audience === "FY UG / M.Tech-II / MCA-II" || event.audience === "All cohorts");
    const categoryMatch = activeCategories.includes(event.category);
    const searchMatch = !search.trim() || (event.title + " " + event.detail + " " + event.audience).toLowerCase().includes(search.trim().toLowerCase());
    return cohortMatch && categoryMatch && searchMatch;
  }), [audience, activeCategories, search]);
  const eventsOnDay = (day: number) => visibleEvents.filter(event => event.start <= dateKey(day, month) && (event.end || event.start) >= dateKey(day, month));
  const selectedEvents = selectedDay ? eventsOnDay(selectedDay) : [];
  const monthStart = dateKey(1, month);
  const monthEnd = dateKey(daysInMonth, month);
  const monthEvents = visibleEvents.filter(event => event.start <= monthEnd && (event.end || event.start) >= monthStart)
    .sort((a, b) => a.start.localeCompare(b.start));
  const upcomingEvents = visibleEvents.filter(event => event.start >= "2027-01-01").sort((a, b) => a.start.localeCompare(b.start)).slice(0, 4);
  const holidayCount = EVENTS.filter(event => event.category === "publicHoliday").length;
  const academicCount = EVENTS.filter(event => event.category === "academic").length;
  const examCount = EVENTS.filter(event => event.category === "exam").length;
  const changeMonth = (direction: number) => {
    setMonth(current => Math.max(0, Math.min(11, current + direction)));
    setSelectedDay(null);
  };
  const toggleCategory = (category: Category) => setActiveCategories(current =>
    current.includes(category) ? current.filter(item => item !== category) : [...current, category]
  );
  const goToMonth = (nextMonth: number) => {
    setMonth(nextMonth);
    setSelectedDay(null);
  };

  return <section className="eh-app">
    <header className="eh-app-header">
      <div className="eh-brand-lockup">
        <div className="eh-brand-mark">G<span>+</span></div>
        <div><strong>Gradly <i>Calendar</i></strong><small>YOUR ACADEMIC YEAR, IN VIEW</small></div>
      </div>
      <div className="eh-header-right"><span className="eh-header-dot" /> GECA · CHHATRAPATI SAMBHAJINAGAR <b>2027</b></div>
    </header>

    <section className="eh-welcome">
      <div className="eh-welcome-copy">
        <span className="eh-overline">PLAN AHEAD. STAY IN THE LOOP.</span>
        <h1>Your year,<br /><em>beautifully organised.</em></h1>
        <p>Academic milestones, examination windows and public holidays — all in one clear calendar.</p>
        <div className="eh-welcome-actions">
          <button type="button" className="eh-today-btn" onClick={() => { goToMonth(0); setView("month"); setSelectedDay(1); }}>Explore calendar <span>↗</span></button>
          <span className="eh-academic-tag"><i /> GECA EVEN SEMESTER · 2026–27</span>
        </div>
      </div>
      <div className="eh-welcome-art" aria-hidden="true">
        <div className="eh-art-card eh-art-card-back"><span>THU</span><b>18</b><small>APRIL</small></div>
        <div className="eh-art-card eh-art-card-front"><div className="eh-art-card-top"><span>YOUR NEXT CHAPTER</span><i>✦</i></div><b>2027</b><div className="eh-art-mini-grid">{Array.from({length: 21}, (_, i) => <i key={i} className={[3, 8, 15, 19].includes(i) ? "marked" : ""} />)}</div><small>MAKE EVERY DAY COUNT</small></div>
        <div className="eh-art-spark eh-art-spark-one">✳</div><div className="eh-art-spark eh-art-spark-two">✦</div>
      </div>
    </section>

    <section className="eh-insight-grid" aria-label="Calendar overview">
      <article className="eh-insight-card eh-insight-primary"><span className="eh-insight-icon">▦</span><div><small>ACADEMIC MILESTONES</small><strong>{academicCount}</strong><span>From the GECA schedule</span></div><i className="eh-insight-watermark">01</i></article>
      <article className="eh-insight-card"><span className="eh-insight-icon exam">✎</span><div><small>EXAMINATION WINDOWS</small><strong>{examCount}</strong><span>Tests, practicals & ESE</span></div><i className="eh-insight-watermark">02</i></article>
      <article className="eh-insight-card eh-insight-holiday"><span className="eh-insight-icon holiday">☀</span><div><small>PUBLIC HOLIDAY DATES</small><strong>{holidayCount}</strong><span>Government reference list</span></div><i className="eh-insight-watermark">03</i></article>
      <article className="eh-insight-card"><span className="eh-insight-icon next">→</span><div><small>NEXT SEMESTER</small><strong>01 <small>JUL</small></strong><span>Instructions resume</span></div><i className="eh-insight-watermark">04</i></article>
    </section>

    <div className="eh-workspace-heading">
      <div><span className="eh-overline">THE BIG PICTURE</span><h2>Explore your calendar</h2><p>Pick a date, discover what’s happening, and plan around it.</p></div>
      <div className="eh-view-toggle" role="group" aria-label="Calendar view">
        <button type="button" className={view === "month" ? "active" : ""} onClick={() => setView("month")}><span>▦</span> Month</button>
        <button type="button" className={view === "agenda" ? "active" : ""} onClick={() => setView("agenda")}><span>☷</span> Agenda</button>
      </div>
    </div>

    <div className="eh-controls">
      <div className="eh-search"><span>⌕</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search exams, holidays, events…" aria-label="Search calendar events" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search">×</button>}</div>
      <label className="eh-cohort-select"><span>VIEW FOR</span><select value={audience} onChange={event => setAudience(event.target.value as "all" | "upper" | "first")}><option value="all">All cohorts</option><option value="upper">SY / TY / Upper years</option><option value="first">FY / First year</option></select></label>
    </div>

    <div className="eh-filter-row"><span>SHOW</span>{(Object.keys(CATEGORY_META) as Category[]).map(category => <button type="button" key={category} className={"eh-filter-chip " + categoryClass(category) + (activeCategories.includes(category) ? " active" : "")} onClick={() => toggleCategory(category)}><i />{CATEGORY_META[category].label}</button>)}</div>

    <div className="eh-main-grid">
      <main className="eh-calendar-panel">
        <div className="eh-calendar-toolbar">
          <div><span className="eh-calendar-kicker">CALENDAR YEAR · 2027</span><h3>{MONTHS[month]} <b>2027</b></h3></div>
          <div className="eh-toolbar-actions">
            <select aria-label="Choose month" value={month} onChange={event => goToMonth(Number(event.target.value))}>{MONTHS.map((name, index) => <option value={index} key={name}>{name}</option>)}</select>
            <button type="button" onClick={() => changeMonth(-1)} disabled={month === 0} aria-label="Previous month">‹</button>
            <button type="button" onClick={() => changeMonth(1)} disabled={month === 11} aria-label="Next month">›</button>
          </div>
        </div>
        <div className="eh-month-track"><i style={{ width: ((month + 1) / 12 * 100) + "%" }} /></div>
        {view === "month" ? <div className="eh-month-grid">
          {WEEKDAYS.map(day => <div className="eh-weekday" key={day}>{day}</div>)}
          {Array.from({length: firstOffset}, (_, index) => <div className="eh-date-empty" key={"blank-" + index} />)}
          {Array.from({length: daysInMonth}, (_, index) => {
            const day = index + 1;
            const dayEvents = eventsOnDay(day);
            const hasHoliday = dayEvents.some(event => event.category === "publicHoliday" || event.category === "holiday");
            return <button type="button" key={day} className={"eh-date-cell" + (day === selectedDay ? " selected" : "") + (dayEvents.length ? " has-events" : "") + (hasHoliday ? " has-holiday" : "")} onClick={() => setSelectedDay(day)}>
              <span className="eh-date-number">{day}</span>
              {dayEvents.length > 0 && <span className="eh-date-dots">{dayEvents.slice(0, 4).map(event => <i key={event.id} className={categoryClass(event.category)} />)}</span>}
              {dayEvents.length > 0 && <small>{dayEvents.length} {dayEvents.length === 1 ? "event" : "events"}</small>}
            </button>;
          })}
        </div> : <div className="eh-agenda">
          {monthEvents.length ? monthEvents.map(event => <button type="button" key={event.id} className="eh-agenda-item" onClick={() => { setSelectedDay(Number(event.start.slice(8, 10))); setView("month"); }}>
            <span className={"eh-agenda-date " + categoryClass(event.category)}><b>{formatDate(event.start, {day:"2-digit"})}</b><small>{formatDate(event.start, {month:"short"}).toUpperCase()}</small></span>
            <span className="eh-agenda-copy"><strong>{event.title}</strong><small>{event.audience}{event.end ? " · " + eventDateLabel(event) : ""}</small></span>
            <i>↗</i>
          </button>) : <div className="eh-empty-state"><b>No matching events</b><span>Try another month or adjust your filters.</span></div>}
        </div>}
        <div className="eh-calendar-footer"><span><i /> SELECT A DATE TO VIEW DETAILS</span><b>{String(month + 1).padStart(2, "0")} / 12</b></div>
      </main>

      <aside className="eh-detail-column">
        <section className="eh-selected-panel">
          <div className="eh-panel-heading"><span>YOUR SELECTED DAY</span><i>✦</i></div>
          {selectedDay ? <>
            <div className="eh-date-display"><div><small>{new Date(year, month, selectedDay).toLocaleDateString("en-IN", {weekday:"long"}).toUpperCase()}</small><strong>{String(selectedDay).padStart(2, "0")}</strong></div><span>{MONTHS[month]}<b>{year}</b></span></div>
            <div className="eh-selected-events">{selectedEvents.length ? selectedEvents.map(event => <article key={event.id} className={"eh-selected-event " + categoryClass(event.category)}>
              <span>{CATEGORY_META[event.category].short}</span><strong>{event.title}</strong><small>{event.audience}</small>{event.detail && <p>{event.detail}</p>}
            </article>) : <div className="eh-no-events"><span>◷</span><strong>A little breathing room.</strong><p>No events are listed for this date in the loaded sources.</p></div>}</div>
          </> : <div className="eh-pick-date"><div className="eh-pick-illustration">✧</div><strong>Choose your day</strong><p>Select any date on the calendar to see exams, academic activities and holidays here.</p></div>}
        </section>
        <section className="eh-up-next-panel"><div className="eh-panel-heading"><span>COMING UP</span><a href="#eh-upcoming-list">VIEW ALL</a></div><div id="eh-upcoming-list" className="eh-upcoming-list">{upcomingEvents.slice(0, 3).map(event => <button type="button" key={event.id} className="eh-upcoming-item" onClick={() => { const d = new Date(event.start + "T00:00:00"); setMonth(d.getMonth()); setSelectedDay(d.getDate()); setView("month"); }}><span className={"eh-upcoming-date " + categoryClass(event.category)}><b>{formatDate(event.start,{day:"2-digit"})}</b><small>{formatDate(event.start,{month:"short"}).toUpperCase()}</small></span><span><strong>{event.title}</strong><small>{CATEGORY_META[event.category].label}</small></span><i>→</i></button>)}</div></section>
      </aside>
    </div>

    <section className="eh-local-card"><div className="eh-local-icon">⌖</div><div><span>CHHATRAPATI SAMBHAJINAGAR · LOCAL UPDATES</span><strong>District holidays, right where you need them.</strong><p>The 2027 district-specific holiday order has not yet been verified. We’ll keep local dates separate from central-government references and GECA academic events, rather than presenting unconfirmed dates as official.</p></div><a href="https://chhatrapatisambhajinagar.maharashtra.gov.in/en/category/news/" target="_blank" rel="noreferrer">District notices ↗</a></section>

    <section className="eh-bottom-cards">
      <article className="eh-note-card"><span className="eh-overline">DON’T MISS THIS</span><h3>Attendance matters.</h3><p>The GECA schedule states that attendance is mandatory from the beginning of the semester. Students with less than 75% attendance will not be allowed to attend ISE-I / ISE-II or the End Semester Examination.</p><div className="eh-note-foot"><i /> ACADEMIC REMINDER · GECA 2026–27</div></article>
      <article className="eh-source-card"><span className="eh-overline">CALENDAR SOURCES</span><h3>Clear dates. Clear sources.</h3><p>Academic milestones come from GECA’s official Even Semester 2026–27 schedule. Public holiday entries are from a Central Government Pune-office reference and do not confirm a GECA closure.</p><div className="eh-source-links"><a href="https://geca.ac.in/" target="_blank" rel="noreferrer">GECA website ↗</a><a href="https://www.passportindia.gov.in/AppOnlineProject/pdf/CIRCULAR_RPO_PUNE.pdf" target="_blank" rel="noreferrer">2027 central holiday circular ↗</a><a href="https://finance.maharashtra.gov.in/en/notice/maharashtra-holidays/" target="_blank" rel="noreferrer">Maharashtra holiday notices ↗</a></div></article>
    </section>
    <footer className="eh-app-footer"><span>GRADLY CALENDAR <i>·</i> 2027</span><span>PLAN WITH PURPOSE. MAKE EVERY DAY COUNT.</span></footer>
  </section>;
}
