import { useMemo, useState } from "react";
import "./EventsHolidaysCalendar.css";

type CalendarFilter = "all" | "academic" | "exam" | "holiday" | "campus";
const MONTHS = ["January", "February", "March", "April", "May", "June"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FILTERS: { id: CalendarFilter; label: string; color: string }[] = [
  { id: "all", label: "All dates", color: "all" },
  { id: "academic", label: "Academic", color: "academic" },
  { id: "exam", label: "Examinations", color: "exam" },
  { id: "holiday", label: "Holidays", color: "holiday" },
  { id: "campus", label: "Campus events", color: "campus" },
];

export default function EventsHolidaysCalendar() {
  const [month, setMonth] = useState(0);
  const [filter, setFilter] = useState<CalendarFilter>("all");
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [view, setView] = useState<"month" | "agenda">("month");
  const year = 2027;
  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = useMemo(() => [...Array(firstOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)], [firstOffset, daysInMonth]);
  const changeMonth = (direction: number) => {
    setMonth((current) => Math.max(0, Math.min(5, current + direction)));
    setSelectedDay(null);
  };

  return <section className="eh-page">
    <header className="eh-hero">
      <div className="eh-hero-copy">
        <div className="eh-eyebrow"><span className="eh-live-dot" /> GECA · ACADEMIC PLANNER <i>2026—27</i></div>
        <h1>Make room for<br /><em>what matters.</em></h1>
        <p>Your semester at a glance. Keep important academic dates, examinations, campus events and holidays in one place.</p>
        <div className="eh-hero-meta"><span><b>EVEN SEMESTER</b> · JAN—JUN 2027</span><span className="eh-pending-pill">OFFICIAL CALENDAR AWAITED</span></div>
      </div>
      <div className="eh-orbit-art" aria-hidden="true"><div className="eh-orbit eh-orbit-one" /><div className="eh-orbit eh-orbit-two" /><div className="eh-orbit-core"><span>G</span><i>✦</i></div><small>PLAN · PREPARE · PROGRESS</small></div>
      <div className="eh-hero-index">01 <span>SEMESTER<br />OVERVIEW</span></div>
    </header>

    <div className="eh-status-banner">
      <span className="eh-status-icon">i</span>
      <div><strong>Waiting for GECA's official 2026–27 Even Semester schedule</strong><p>This calendar is prepared for January–June 2027. Dates will be published here only after verification against an official GECA notice. No previous-year dates have been carried forward.</p></div>
      <span className="eh-status-tag">PROVISIONAL</span>
    </div>

    <div className="eh-stat-grid">
      <article><span>ACADEMIC MILESTONES</span><strong>—</strong><small>Awaiting official schedule</small></article>
      <article><span>EXAMINATION DATES</span><strong>—</strong><small>Not announced here yet</small></article>
      <article><span>OFFICIAL HOLIDAYS</span><strong>—</strong><small>Awaiting verified list</small></article>
      <article><span>CAMPUS EVENTS</span><strong>—</strong><small>GECA announcements</small></article>
    </div>

    <div className="eh-section-head"><div><span>02 / YOUR CALENDAR</span><h2>Every date, in its place.</h2><p>Browse the even semester month by month.</p></div><div className="eh-view-switch"><button className={view === "month" ? "active" : ""} onClick={() => setView("month")}>▦ Month</button><button className={view === "agenda" ? "active" : ""} onClick={() => setView("agenda")}>☷ Agenda</button></div></div>
    <div className="eh-calendar-layout">
      <div className="eh-calendar-card">
        <div className="eh-calendar-top"><div><span>ACADEMIC YEAR 2026—27</span><h3>{MONTHS[month]} <b>{year}</b></h3></div><div className="eh-month-nav"><button onClick={() => changeMonth(-1)} disabled={month === 0} aria-label="Previous month">←</button><button onClick={() => changeMonth(1)} disabled={month === 5} aria-label="Next month">→</button></div></div>
        <div className="eh-month-progress"><i style={{ width: ((month + 1) / 6 * 100) + "%" }} /></div>
        {view === "month" ? <div className="eh-calendar-grid">
          {WEEKDAYS.map((day) => <div className="eh-weekday" key={day}>{day}</div>)}
          {cells.map((day, index) => <button key={index} disabled={!day} className={"eh-day" + (day === selectedDay ? " selected" : "") + (!day ? " blank" : "")} onClick={() => setSelectedDay(day)}>{day && <><span>{day}</span><i /></>}</button>)}
        </div> : <div className="eh-agenda-empty"><span>◷</span><strong>No verified dates published yet</strong><p>Once GECA releases its 2026–27 even-semester schedule, its milestones will appear here in date order.</p></div>}
        <div className="eh-calendar-foot"><span>MONTH {String(month + 1).padStart(2, "0")} OF 06</span><span>JANUARY — JUNE 2027</span></div>
      </div>
      <aside className="eh-side-panel">
        <div className="eh-side-title"><span>DATE DETAILS</span><b>{selectedDay ? String(selectedDay).padStart(2, "0") + " " + MONTHS[month].slice(0, 3).toUpperCase() : "SELECT A DATE"}</b></div>
        {selectedDay ? <div className="eh-selected-detail"><div className="eh-selected-number">{String(selectedDay).padStart(2, "0")}</div><strong>{MONTHS[month]} {selectedDay}, {year}</strong><p>No official academic activity is confirmed for this date yet. Check back when GECA publishes its calendar.</p><span className="eh-unverified-label">AWAITING OFFICIAL CONFIRMATION</span></div> : <div className="eh-select-prompt"><span>✧</span><strong>Your day, decoded.</strong><p>Select any date on the calendar to view its academic details, once published.</p></div>}
        <div className="eh-legend"><span>CALENDAR KEY</span>{FILTERS.slice(1).map((item) => <div key={item.id}><i className={"eh-key eh-key-" + item.color} />{item.label}</div>)}</div>
      </aside>
    </div>

    <div className="eh-bottom-grid">
      <section className="eh-upcoming-card"><div className="eh-section-mini"><span>03 / WHAT'S NEXT</span><b>UPCOMING TIMELINE</b></div><div className="eh-empty-timeline"><span>✦</span><div><strong>Your semester timeline is taking shape.</strong><p>Attendance reviews, tests, submissions, practicals, theory examinations and result dates will appear here after official verification.</p></div></div></section>
      <section className="eh-source-card"><span>04 / TRUSTED SOURCE</span><strong>Only official dates belong here.</strong><p>Gradly will distinguish official GECA academic notices from campus announcements and general public holidays.</p><a href="https://geca.ac.in/" target="_blank" rel="noreferrer">Visit GECA website ↗</a><small>Government College of Engineering, Chhatrapati Sambhajinagar</small></section>
    </div>
    <footer className="eh-footnote">GRADLY EVENTS & HOLIDAYS <span>·</span> GECA EVEN SEMESTER 2026—27 <span>·</span> VERIFIED INFORMATION FIRST</footer>
  </section>;
}
