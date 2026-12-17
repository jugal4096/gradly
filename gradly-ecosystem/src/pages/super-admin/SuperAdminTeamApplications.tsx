import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock3, RefreshCw, Search, ShieldCheck, UserRound, XCircle } from "lucide-react";
import "./SuperAdminTeamApplications.css";

const API_ROOT = ((import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api").trim().replace(/\/+$/, "").replace(/\/api$/i, "")) + "/api";
type Role = "CO_DEVELOPER" | "ADMIN" | "INSTITUTE_ADMIN";
type Status = "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";
type Application = {
  id: string; role: Role; status: Status; full_name: string; email: string; mobile_number: string;
  institution: string; department?: string | null; course?: string | null; study_year?: string | null;
  city?: string | null; linkedin_url?: string | null; application_data?: Record<string, string>;
  review_note?: string | null; created_at: string; reviewed_at?: string | null;
};
const roleLabels: Record<Role, string> = { CO_DEVELOPER: "Co-Developer", ADMIN: "Admin", INSTITUTE_ADMIN: "Institute Admin" };
const statusLabels: Record<Status, string> = { PENDING: "Pending", UNDER_REVIEW: "Under review", APPROVED: "Approved", REJECTED: "Rejected" };
const statusOptions: { value: Status | "ALL"; label: string }[] = [
  { value: "ALL", label: "All applications" }, { value: "PENDING", label: "Pending" },
  { value: "UNDER_REVIEW", label: "Under review" }, { value: "APPROVED", label: "Approved" }, { value: "REJECTED", label: "Rejected" },
];
function token() { return localStorage.getItem("gradly_super_admin_token"); }
function date(value?: string | null) { return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—"; }

export default function SuperAdminTeamApplications() {
  const [items, setItems] = useState<Application[]>([]);
  const [status, setStatus] = useState<Status | "ALL">("PENDING");
  const [role, setRole] = useState<Role | "ALL">("ALL");
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const authToken = token();
    if (!authToken) { setError("Your Super Admin session is missing. Sign in again."); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams();
      if (role !== "ALL") params.set("role", role);
      const response = await fetch(`${API_ROOT}/super-admin/team-applications?${params.toString()}`, {
        headers: { Authorization: `Bearer ${authToken}`, Accept: "application/json" },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Unable to load applications (${response.status}).`);
      const records = Array.isArray(data.applications) ? data.applications as Application[] : [];
      setItems(records);
      setSelectedId(previous => records.some(item => item.id === previous) ? previous : records[0]?.id || "");
      const selected = records.find(item => item.id === selectedId);
      if (selected) setReviewNote(selected.review_note || "");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load applications."); }
    finally { setLoading(false); }
  }, [role, selectedId]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items.filter(item => status === "ALL" || item.status === status);
    return items.filter(item => (status === "ALL" || item.status === status) && [item.full_name, item.email, item.institution, item.department, item.city, roleLabels[item.role]].some(value => String(value || "").toLowerCase().includes(q)));
  }, [items, search, status]);
  const selected = filtered.find(item => item.id === selectedId) || filtered[0] || null;
  useEffect(() => { setReviewNote(selected?.review_note || ""); }, [selected?.id]);
  const counts = useMemo(() => ({
    pending: items.filter(item => item.status === "PENDING").length,
    review: items.filter(item => item.status === "UNDER_REVIEW").length,
    approved: items.filter(item => item.status === "APPROVED").length,
  }), [items]);

  async function updateStatus(nextStatus: Exclude<Status, "PENDING">) {
    if (!selected) return;
    const authToken = token();
    if (!authToken) { setError("Your Super Admin session is missing. Sign in again."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(`${API_ROOT}/super-admin/team-applications/${selected.id}/review`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${authToken}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ status: nextStatus, review_note: reviewNote }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not update this application.");
      setNotice(`Application marked ${statusLabels[nextStatus].toLowerCase()}.`);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update this application."); }
    finally { setSaving(false); }
  }

  const details = selected?.application_data || {};
  return <main className="sta-page">
    <header className="sta-header"><div><span className="sta-kicker">PEOPLE OPERATIONS · RECRUITMENT</span><h1>Gradly Team applications</h1><p>Review people who want to contribute to the Gradly ecosystem. These applications are separate from institution administrator requests.</p></div><button type="button" className="sta-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={16} className={loading ? "sta-spin" : ""}/> Refresh</button></header>
    <section className="sta-stats"><div><span>Pending</span><strong>{counts.pending}</strong></div><div><span>Under review</span><strong>{counts.review}</strong></div><div><span>Approved</span><strong>{counts.approved}</strong></div><div className="sta-stat-note"><ShieldCheck size={20}/><span>Only Super Admin can change application status. Approval does not automatically assign platform permissions.</span></div></section>
    <section className="sta-toolbar"><div className="sta-tabs">{statusOptions.map(option => <button type="button" key={option.value} className={status === option.value ? "active" : ""} onClick={() => setStatus(option.value)}>{option.label}</button>)}</div><select aria-label="Filter by role" value={role} onChange={event => setRole(event.target.value as Role | "ALL")}><option value="ALL">All roles</option><option value="CO_DEVELOPER">Co-Developer</option><option value="ADMIN">Admin</option><option value="INSTITUTE_ADMIN">Institute Admin</option></select><label className="sta-search"><Search size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search applicants or institutions"/></label></section>
    {error && <div className="sta-alert error">{error}</div>}{notice && <div className="sta-alert success">{notice}</div>}
    <section className="sta-workspace">
      <div className="sta-list-panel"><div className="sta-panel-head"><strong>Applications</strong><span>{filtered.length}</span></div>
        {loading ? <div className="sta-empty">Loading applications…</div> : filtered.length === 0 ? <div className="sta-empty"><UserRound size={26}/><strong>No applications found</strong><span>Try another status or role filter.</span></div> : <div className="sta-list">{filtered.map(item => <button type="button" key={item.id} className={`sta-row ${selected?.id === item.id ? "selected" : ""}`} onClick={() => { setSelectedId(item.id); setReviewNote(item.review_note || ""); setNotice(""); }}>
          <span className="sta-avatar">{item.full_name.trim().charAt(0).toUpperCase()}</span><span className="sta-row-main"><strong>{item.full_name}</strong><small>{roleLabels[item.role]}</small><small>{item.institution}</small></span><span className={`sta-pill ${item.status.toLowerCase()}`}>{statusLabels[item.status]}</span>
        </button>)}</div>}
      </div>
      <div className="sta-detail-panel">{!selected ? <div className="sta-empty"><UserRound size={28}/><strong>Select an application</strong><span>Applicant details will appear here.</span></div> : <>
        <div className="sta-detail-head"><div><span className="sta-kicker">APPLICATION DETAILS</span><h2>{selected.full_name}</h2><p>{roleLabels[selected.role]} · Submitted {date(selected.created_at)}</p></div><span className={`sta-pill large ${selected.status.toLowerCase()}`}>{statusLabels[selected.status]}</span></div>
        <div className="sta-detail-grid"><div><span>Email</span><strong>{selected.email}</strong></div><div><span>Mobile</span><strong>{selected.mobile_number}</strong></div><div><span>Institution</span><strong>{selected.institution}</strong></div><div><span>Department</span><strong>{selected.department || "—"}</strong></div><div><span>Course</span><strong>{selected.course || "—"}</strong></div><div><span>Year / Position</span><strong>{selected.study_year || "—"}</strong></div><div><span>City</span><strong>{selected.city || "—"}</strong></div><div><span>LinkedIn</span><strong>{selected.linkedin_url ? <a href={selected.linkedin_url} target="_blank" rel="noreferrer">Open profile ↗</a> : "—"}</strong></div></div>
        <div className="sta-answer-block"><span>ROLE-SPECIFIC RESPONSES</span>{Object.entries(details).map(([key, value]) => <div key={key}><small>{key.replace(/_/g, " ")}</small><p>{String(value || "—")}</p></div>)}</div>
        <label className="sta-review-note"><span>Message to applicant (visible in application tracker)</span><textarea value={reviewNote} onChange={event => setReviewNote(event.target.value)} rows={3} maxLength={2000} placeholder="Add feedback or next steps…"/></label>
        <div className="sta-review-actions"><button type="button" className="sta-under-review" disabled={saving} onClick={() => void updateStatus("UNDER_REVIEW")}><Clock3 size={15}/> Mark under review</button><button type="button" className="sta-reject" disabled={saving} onClick={() => void updateStatus("REJECTED")}><XCircle size={15}/> Reject</button><button type="button" className="sta-approve" disabled={saving} onClick={() => void updateStatus("APPROVED")}><CheckCircle2 size={15}/> Approve</button></div>
        <p className="sta-security-note">Review status only. Team membership, credentials and administrative permissions must be provisioned separately after approval.</p>
      </>}</div>
    </section>
  </main>;
}
