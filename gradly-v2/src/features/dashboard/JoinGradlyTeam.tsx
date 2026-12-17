import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";
import "./JoinGradlyTeam.css";

const API = (import.meta.env.VITE_API_BASE_URL || "https://gradly-backend-1q7s.onrender.com").replace(/\/+$/, "");
type Role = "CO_DEVELOPER" | "ADMIN" | "INSTITUTE_ADMIN";
type Application = { id: string; role: Role; status: string; created_at: string; review_note?: string | null };
type FormState = Record<string, string>;
const emptyForm: FormState = {
  full_name: "", email: "", mobile_number: "", institution: "", department: "",
  course: "", study_year: "", city: "", linkedin_url: "", github_url: "",
  portfolio_url: "", skills: "", experience: "", interests: "", coordination_experience: "",
  position: "", student_reach: "", availability: "", motivation: "",
};
const roles: { id: Role; title: string; tag: string; description: string; points: string[] }[] = [
  { id: "CO_DEVELOPER", title: "Co-Developer", tag: "BUILD THE PRODUCT", description: "Help design, develop and improve the Gradly platform.", points: ["Frontend, backend and database work", "Testing, integrations and product improvements"] },
  { id: "ADMIN", title: "Admin", tag: "RUN THE ECOSYSTEM", description: "Support day-to-day platform operations and the Gradly community.", points: ["Student support and coordination", "Content, communication and operations"] },
  { id: "INSTITUTE_ADMIN", title: "Institute Admin", tag: "CONNECT YOUR CAMPUS", description: "Help Gradly coordinate with students and representatives at your institution.", points: ["Campus-level coordination", "Student onboarding and institutional feedback"] },
];
const statusLabel: Record<string, string> = { PENDING: "Pending", UNDER_REVIEW: "Under review", APPROVED: "Approved", REJECTED: "Rejected" };

export default function JoinGradlyTeam() {
  const { user, isGuest, loginWithGoogle } = useAuth();
  const [role, setRole] = useState<Role>("CO_DEVELOPER");
  const [form, setForm] = useState<FormState>(() => ({ ...emptyForm }));
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setForm(current => ({
      ...current,
      full_name: current.full_name || user?.displayName || "",
      email: current.email || user?.email || "",
    }));
  }, [user]);

  const loadApplications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API}/api/team-applications/mine`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not load your applications.");
      setApplications(Array.isArray(data.applications) ? data.applications : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your applications.");
    } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { void loadApplications(); }, [loadApplications]);

  const activeForRole = useMemo(
    () => applications.some(item => item.role === role && ["PENDING", "UNDER_REVIEW"].includes(item.status)),
    [applications, role]
  );

  function update(key: string, value: string) {
    setForm(current => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) { setError("Sign in with your Gradly account before submitting."); return; }
    setSubmitting(true); setError(""); setNotice("");
    try {
      const token = await user.getIdToken();
      const applicationData: FormState = { motivation: form.motivation };
      if (role === "CO_DEVELOPER") {
        applicationData.skills = form.skills;
        applicationData.experience = form.experience;
        applicationData.github_url = form.github_url;
        applicationData.portfolio_url = form.portfolio_url;
        applicationData.availability = form.availability;
      } else if (role === "ADMIN") {
        applicationData.interests = form.interests;
        applicationData.coordination_experience = form.coordination_experience;
        applicationData.availability = form.availability;
      } else {
        applicationData.position = form.position;
        applicationData.student_reach = form.student_reach;
        applicationData.availability = form.availability;
      }
      const response = await fetch(`${API}/api/team-applications`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          role, full_name: form.full_name, email: form.email, mobile_number: form.mobile_number,
          institution: form.institution, department: form.department, course: form.course,
          study_year: form.study_year, city: form.city, linkedin_url: form.linkedin_url,
          application_data: applicationData,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Application submission failed.");
      setNotice("Your application has reached the Gradly Super Admin review queue.");
      setForm(current => ({ ...emptyForm, full_name: current.full_name, email: current.email, institution: current.institution, department: current.department, course: current.course, study_year: current.study_year, city: current.city }));
      await loadApplications();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Application submission failed.");
    } finally { setSubmitting(false); }
  }

  const field = (key: string, label: string, placeholder: string, required = false, type = "text") => (
    <label className="jgt-field" key={key}><span>{label}{required && <i> *</i>}</span>
      <input type={type} value={form[key] || ""} onChange={event => update(key, event.target.value)} placeholder={placeholder} required={required} maxLength={key === "motivation" ? 2000 : 500} />
    </label>
  );

  return <div className="jgt-page">
    <section className="jgt-hero">
      <div className="jgt-hero-copy"><span className="jgt-eyebrow">GRADLY · PEOPLE & COMMUNITY</span>
        <h1>Build what comes <em>next.</em></h1>
        <p>Gradly is growing, and we’re looking for thoughtful people who want to make academic life simpler for students. Find your place on the team.</p>
        <div className="jgt-hero-meta"><span>01 · Choose a role</span><span>02 · Share your details</span><span>03 · Meet the team</span></div>
      </div>
      <div className="jgt-hero-mark"><span>G</span><small>BETTER TOGETHER</small></div>
    </section>

    <section className="jgt-section"><div className="jgt-section-heading"><div><span>FIND YOUR PLACE</span><h2>How would you like to contribute?</h2></div><p>Choose the role that best matches your skills and the way you want to contribute.</p></div>
      <div className="jgt-role-grid">{roles.map(item => <button type="button" key={item.id} className={`jgt-role-card ${role === item.id ? "selected" : ""}`} onClick={() => { setRole(item.id); setError(""); setNotice(""); }}>
        <span className="jgt-role-tag">{item.tag}</span><strong>{item.title}</strong><p>{item.description}</p><ul>{item.points.map(point => <li key={point}>{point}</li>)}</ul><span className="jgt-role-select">{role === item.id ? "Selected ✓" : "Select this role →"}</span>
      </button>)}</div>
    </section>

    <section className="jgt-form-section"><div className="jgt-form-intro"><span>YOUR APPLICATION</span><h2>Let’s get to know you.</h2><p>Share a few details so the Gradly team can understand your interests and how you could contribute.</p>
      <div className="jgt-note"><strong>A note about access</strong><p>Every application is reviewed by Super Admin. Applying does not grant team permissions or administrative access.</p></div>
      {user && <div className="jgt-account-chip"><span className="jgt-account-dot"/> Signed in as <b>{user.email}</b></div>}
    </div>
    <form className="jgt-form" onSubmit={submit}>
      {!user ? <div className="jgt-signin"><h3>Sign in to apply</h3><p>Applications are linked to your Gradly account so you can track their status later.</p><button type="button" onClick={() => void loginWithGoogle()}>Continue with Google →</button></div> : <>
        <div className="jgt-form-top"><span>APPLYING FOR</span><strong>{roles.find(item => item.id === role)?.title}</strong></div>
        <div className="jgt-fields">
          {field("full_name", "Full name", "Your name", true)}
          {field("email", "Email address", "Your Gradly account email", true, "email")}
          {field("mobile_number", "Mobile number", "10-digit mobile number", true, "tel")}
          {field("institution", "College / Institution", "Your institution", true)}
          {field("department", "Department", "e.g. Information Technology")}
          {field("course", "Course / Programme", "e.g. B.Tech")}
          {field("study_year", "Current year / position", "e.g. Final year")}
          {field("city", "City", "Your city")}
          {field("linkedin_url", "LinkedIn profile", "https://linkedin.com/in/…", false, "url")}
        </div>
        <div className="jgt-role-fields"><span>ROLE-SPECIFIC DETAILS</span>
          {role === "CO_DEVELOPER" && <div className="jgt-fields">
            {field("skills", "Technical skills", "e.g. React, TypeScript, Node.js, SQL", true)}
            {field("github_url", "GitHub profile", "https://github.com/…", false, "url")}
            {field("portfolio_url", "Portfolio / project link", "https://…", false, "url")}
            {field("experience", "Projects or experience", "Tell us about something you have built")}
            {field("availability", "Weekly availability", "e.g. 6–8 hours per week")}
          </div>}
          {role === "ADMIN" && <div className="jgt-fields">
            {field("interests", "Areas you would like to handle", "e.g. student support, operations, content", true)}
            {field("coordination_experience", "Coordination experience", "Clubs, events, communities or volunteering")}
            {field("availability", "Weekly availability", "e.g. 4–5 hours per week")}
          </div>}
          {role === "INSTITUTE_ADMIN" && <div className="jgt-fields">
            {field("position", "Your position at the institution", "e.g. Student representative / ITSA member", true)}
            {field("student_reach", "Student network / reach", "How could you coordinate with students?")}
            {field("availability", "Weekly availability", "e.g. 3–4 hours per week")}
          </div>}
        </div>
        <label className="jgt-field jgt-full"><span>Why do you want to join Gradly? <i>*</i></span><textarea value={form.motivation} onChange={event => update("motivation", event.target.value)} rows={4} maxLength={2000} placeholder="Tell us what interests you about Gradly and what you hope to contribute…" required/></label>
        {activeForRole && <div className="jgt-inline-warning">You already have an active application for this role. Track it in Your applications below.</div>}
        {error && <div className="jgt-alert error" role="alert">{error}</div>}
        {notice && <div className="jgt-alert success" role="status">{notice}</div>}
        <div className="jgt-submit-row"><span>Your information is shared only with the authorised Gradly review team.</span><button type="submit" disabled={submitting || activeForRole}>{submitting ? "Submitting…" : "Submit application →"}</button></div>
      </>}
    </form></section>

    <section className="jgt-history"><div className="jgt-section-heading"><div><span>APPLICATION TRACKER</span><h2>Your applications</h2></div><button type="button" onClick={() => void loadApplications()} disabled={!user || loading}>{loading ? "Refreshing…" : "Refresh ↻"}</button></div>
      {!user ? <p className="jgt-history-empty">Sign in to view application history.</p> : applications.length === 0 ? <p className="jgt-history-empty">{loading ? "Loading your applications…" : "You haven’t submitted a Gradly Team application yet."}</p> : <div className="jgt-history-list">{applications.map(item => <div className="jgt-history-item" key={item.id}><div><strong>{roles.find(r => r.id === item.role)?.title || item.role}</strong><small>Submitted {new Date(item.created_at).toLocaleDateString("en-IN")}</small>{item.review_note && <p>{item.review_note}</p>}</div><span className={`jgt-status ${item.status.toLowerCase()}`}>{statusLabel[item.status] || item.status}</span></div>)}</div>}
    </section>
  </div>;
}
