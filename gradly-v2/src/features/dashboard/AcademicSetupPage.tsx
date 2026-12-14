import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import "./AcademicSetupPage.css";
import { availableSemesterOptions, calculateAcademicGapYears, resolveCurrentSemesterSelection } from "./academic-setup-state";

const API = (import.meta.env.VITE_API_BASE_URL || "https://gradly-backend-1q7s.onrender.com").replace(/\/+$/, "");
type Branch = { id: string; name: string; code?: string | null; program_id: string; program_name: string; program_level?: string | null };
type Institution = { id: string; name: string; branches: Branch[] };
type Curriculum = { id: string; scheme_name: string; scheme_id?: string; scheme_code?: string | null; version?: string | number | null; total_semesters?: number | null; configured_semesters?: number | null };
type AdmissionMode = { id: string; mode_code: string; mode_name: string; entry_semester: number };
type AcademicStatus = "ENROLLED" | "GRADUATED";
type EnrollmentPreview = {
  recognized: boolean; requiresConfirmation: boolean; unknown?: string; message?: string;
  programme?: string; programId?: string; branch?: string; branchId?: string; specialization?: string | null; specializationId?: string | null;
  curriculumId?: string; curriculumName?: string; scheme?: string;
  admissionYear?: number; admissionMode?: string; admissionModeId?: string | null; entrySemester?: number;
  curriculumOptions?: Curriculum[]; totalSemesters?: number; schemeId?: string; schemeCode?: string | null;
  parsed?: { prefix: string; admissionYear: number; admissionModeCode: string; branchCode: string };
  expected?: { expectedSemester: number | null; academicYear: string; semesterType: "ODD" | "EVEN"; expectedDurationEnded: boolean; expectedGraduationSession: string; academicYearLabel: string | null };
};

function validateEnrollmentNumber(value: string): string | null {
  if (!value) return "Invalid enrollment number."; 
  if (!/^(BE|BT|MC|ME|MT)/.test(value)) return "Invalid enrollment number."; 
  if (value[7] !== "F") return "Invalid enrollment number."; 
  if (value.length !== 11) return "Invalid enrollment number."; 
  if (!/^\d{2}$/.test(value.slice(2, 4))) return "Invalid enrollment number."; 
  if (!/^[FS]$/.test(value[4] || "")) return "Invalid enrollment number.";
  if ((value.startsWith("ME") || value.startsWith("MT")) && value[4] !== "F") return "Invalid enrollment number."; 
  if (!/^\d{2}$/.test(value.slice(5, 7))) return "Invalid enrollment number."; 
  if (!/^\d{3}$/.test(value.slice(-3))) return "Invalid enrollment number. The last three characters must contain only digits."; 
  return null;
}
export default function AcademicSetupPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const searchTimer = useRef<number | undefined>(undefined);
  const searchSequence = useRef(0);
  const previewSequence = useRef(0);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [selected, setSelected] = useState<Institution | null>(null);
  const [institutionPickerTouched, setInstitutionPickerTouched] = useState(false);
  const [programId, setProgramId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [curriculumId, setCurriculumId] = useState("");
  const [admissionModes, setAdmissionModes] = useState<AdmissionMode[]>([]);
  const theme = "light" as const;
  const [expectedSemester, setExpectedSemester] = useState<number | null>(null);
  const [expectedDurationEnded, setExpectedDurationEnded] = useState(false);
  const [selectedCurrentSemester, setSelectedCurrentSemester] = useState("");
  const selectedCurrentSemesterRef = useRef("");
  const hasManuallySelectedSemester = useRef(false);
  const [predictionConfirmed, setPredictionConfirmed] = useState<boolean | null>(null);
  const [editingPrediction, setEditingPrediction] = useState(false);
  const [confirmedAdmissionMode, setConfirmedAdmissionMode] = useState("");
  const [gapAcademicYearFrom, setGapAcademicYearFrom] = useState("");
  const [gapAcademicYearTo, setGapAcademicYearTo] = useState("");
  const [grievanceReason, setGrievanceReason] = useState("");
  const [grievanceDescription, setGrievanceDescription] = useState("");
  const [grievanceAttachment, setGrievanceAttachment] = useState<File | null>(null);
  const [grievanceBusy, setGrievanceBusy] = useState(false);
  const [grievances, setGrievances] = useState<Array<{id:string;category:string;description:string;status:string;adminNote?:string|null;createdAt:string}>>([]);
  const [, setInstitutionRequests] = useState<Array<{id:string;collegeName:string;locality:string;status:string;createdAt:string;reviewedAt?:string|null}>>([]);
  const [preview, setPreview] = useState<EnrollmentPreview | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [enrollment, setEnrollment] = useState("");
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [requestName, setRequestName] = useState("");
  const [requestCity, setRequestCity] = useState("");
  const [requestBusy, setRequestBusy] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [supportModal, setSupportModal] = useState<"institution" | "appeal" | null>(null);
  const [appealSent, setAppealSent] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  const programs = Array.from(new Map((selected?.branches || []).map(b => [b.program_id, { id: b.program_id, name: b.program_name }])).values());
  if (preview?.programId && preview.programme && !programs.some(p => p.id === preview.programId)) programs.push({ id: preview.programId, name: preview.programme });
  const branches = (selected?.branches || []).filter(b => b.program_id === programId);
  if (preview?.branchId && preview.branch && preview.programId === programId && !branches.some(b => b.id === preview.branchId)) {
    branches.push({ id: preview.branchId, name: preview.branch, program_id: preview.programId, program_name: preview.programme || "", code: null });
  }
  const selectedCurriculum = curricula.find(item => item.id === curriculumId);
  const semesterCount = Number(selectedCurriculum?.total_semesters || selectedCurriculum?.configured_semesters || preview?.totalSemesters) || 0;
  const selectedAdmissionMode = admissionModes.find(item => item.mode_name === confirmedAdmissionMode);
  const predictedEntrySemester = selectedAdmissionMode?.entry_semester ?? preview?.entrySemester ?? 1;
  const availableSemesters = availableSemesterOptions(semesterCount, predictedEntrySemester, expectedSemester, preview?.expected?.semesterType, expectedDurationEnded);
  const enrollmentPrefix = enrollment.trim().toUpperCase().slice(0, 2);
  const eligibleCurricula = curricula.filter(item => {
    const normalized = item.scheme_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (enrollmentPrefix === "BE" || enrollmentPrefix === "ME") return /^new cbcs(?:\s|$)/.test(normalized) && !/\b(nep|new education policy|national education policy)\b/.test(normalized);
    if (enrollmentPrefix === "BT" || enrollmentPrefix === "MT") return /\b(nep|new education policy|national education policy)\b/.test(normalized) && !/\b(cbcs|legacy)\b/.test(normalized);
    return enrollmentPrefix === "MC";
  });
  const adjustedExpectedSemester = expectedSemester !== null && expectedSemester >= predictedEntrySemester && expectedSemester <= semesterCount ? expectedSemester : null;
  const academicGapYears = calculateAcademicGapYears(adjustedExpectedSemester, selectedCurrentSemester);
  const currentAcademicYearStart = new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
  const academicYearBase = Number(preview?.admissionYear || currentAcademicYearStart);
  const academicYearOptions = Array.from({ length: Math.max(1, currentAcademicYearStart - academicYearBase + 1) }, (_, index) => academicYearBase + index)
    .filter(year => year <= currentAcademicYearStart)
    .map(year => ({ value: String(year), label: year + "-" + String(year + 1).slice(-2) }));

  // GECA is the primary institute for the current Gradly launch. Resolve it from
  // the live institution directory so the selected record always carries its real branches.
  useEffect(() => {
    if (selected || query || institutionPickerTouched) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(API + "/api/academic/institutions/search?q=" + encodeURIComponent("GECA"));
        const payload = await response.json();
        if (!response.ok || cancelled) return;
        const matches = Array.isArray(payload.data) ? payload.data as Institution[] : [];
        const geca = matches.find(item => item.id === "0072cf6d-55a1-54e1-9a8c-767d8058f60a")
          || matches.find(item => /government college of engineering.*(chhatrapati sambhajinagar|aurangabad)/i.test(item.name));
        if (geca && !cancelled) {
          setSelected(geca);
          setQuery(geca.name);
          setInstitutions([]);
        }
      } catch {
        // Keep the institution picker usable if the directory is temporarily unavailable.
      }
    })();
    return () => { cancelled = true; };
  }, [selected, query, institutionPickerTouched]);


  useEffect(() => {
    if (!supportModal) return;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setSupportModal(null); };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [supportModal]);

  useEffect(() => {
    if (academicGapYears === 0) { setGapAcademicYearFrom(""); setGapAcademicYearTo(""); return; }
    const defaultFrom = String(Math.max(academicYearBase, currentAcademicYearStart - academicGapYears));
    setGapAcademicYearFrom(defaultFrom);
    setGapAcademicYearTo(String(Number(defaultFrom) + academicGapYears));
  }, [academicGapYears, academicYearBase, currentAcademicYearStart]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void (async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch(API + "/api/student/profile", { headers: { Authorization: "Bearer " + token } });
        const data = await response.json().catch(() => ({}));
        const existingProfile = data.profile ?? data.data?.profile ?? null;
        // A new Firebase identity has no academic profile yet. A 404 is also a
        // valid first-run response from deployments that don't return profile:null.
        if (!cancelled && (response.status === 404 || (response.ok && !existingProfile))) setWelcomeOpen(true);
        if (response.ok && existingProfile && !cancelled) {
          const p = existingProfile;
          localStorage.setItem("gradly_student_profile", JSON.stringify({
            institutionId: p.institution_id || "", institutionName: p.institution_name || "",
            programId: p.program_id || "", programName: p.program_name || "",
            branchId: p.branch_id || "", branchName: p.branch_name || "",
            curriculumId: p.curriculum_id || "", semester: String(p.current_semester_number || ""),
            enrollment: p.student_identifier || "", admissionYear: String(p.admission_year || ""),
            admissionMode: p.admission_mode_name || "Regular", admissionNumber: "", scheme: p.scheme_name || "",
            academicProfileConfirmed: Boolean(p.academic_profile_confirmed), pendingBacklogCount: p.pending_backlog_count ?? null,
            academicGapYears: p.academic_gap_years ?? null, predictedSemesterNumber: p.predicted_semester_number ?? null,
          }));
          localStorage.setItem("gradly_user_last_section_" + user.uid, "home");
          navigate("/dashboard", { replace: true });
        }
      } catch { /* A missing profile is expected during first-time setup. */ }
    })();
    return () => { cancelled = true; };
  }, [user, navigate]);


  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void (async () => {
      try {
        const token = await user.getIdToken();
        const [institutionResponse, grievanceResponse] = await Promise.all([
          fetch(API + "/api/student/institution-requests", { headers: { Authorization: "Bearer " + token } }),
          fetch(API + "/api/student/enrollment-grievances", { headers: { Authorization: "Bearer " + token } }),
        ]);
        const [institutionData, grievanceData] = await Promise.all([institutionResponse.json(), grievanceResponse.json()]);
        if (!cancelled && institutionResponse.ok) setInstitutionRequests(Array.isArray(institutionData.requests) ? institutionData.requests : []);
        if (!cancelled && grievanceResponse.ok) setGrievances(Array.isArray(grievanceData.grievances) ? grievanceData.grievances : []);
      } catch { /* Tracking remains available when the API is reachable. */ }
    })();
    return () => { cancelled = true; };
  }, [user]);

  async function fetchEnrollmentDetails(requestedCurriculumId?: string) {
    const sequence = ++previewSequence.current;
    const curriculumRecheck = Boolean(requestedCurriculumId);
    setError("");
    if (!curriculumRecheck) {
      setPreview(null); setProgramId(""); setBranchId(""); setCurricula([]); setCurriculumId(""); setAdmissionModes([]);
      setSelectedCurrentSemester(""); selectedCurrentSemesterRef.current = ""; setExpectedSemester(null); setExpectedDurationEnded(false); setGapAcademicYearFrom(""); setGapAcademicYearTo("");
      hasManuallySelectedSemester.current = false; setPredictionConfirmed(null);
    } else if (requestedCurriculumId) {
      setCurriculumId(requestedCurriculumId);
    }
    const normalizedEnrollment = enrollment.trim().toUpperCase();
    const enrollmentError = validateEnrollmentNumber(normalizedEnrollment);
    if (enrollmentError) { setError(enrollmentError); return; }
    if (!selected || !normalizedEnrollment || !user) { setError("Select your institution and enter your enrollment number first."); return; }
    setPreviewBusy(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch(API + "/api/student/enrollment/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ institutionId: selected.id, enrollmentNumber: normalizedEnrollment, ...(requestedCurriculumId ? { curriculumId: requestedCurriculumId } : {}) }),
      });
      const payload = await response.json();
      if (sequence !== previewSequence.current) return;
      if (!response.ok) {
        if (response.status === 400) { setError(payload.code === "ENROLLMENT_ALREADY_CLAIMED" ? payload.message : "Invalid enrollment number."); setPreview(null); setExpectedSemester(null); return; }
        throw new Error(payload.message || "Unable to identify academic details.");
      }
      const result = payload.data as EnrollmentPreview;
      setPreview(result);
      if (result.programId) setProgramId(result.programId);
      if (result.branchId) setBranchId(result.branchId);
      if (result.admissionMode) setConfirmedAdmissionMode(result.admissionMode);

      if (result.curriculumOptions) setCurricula(result.curriculumOptions);
      const modeParams = new URLSearchParams({ institutionId: selected.id, programmePrefix: normalizedEnrollment.slice(0, 2) });
      const modeResponse = await fetch(API + "/api/academic/admission-modes?" + modeParams.toString());
      const modePayload = await modeResponse.json();
      if (sequence !== previewSequence.current) return;
      if (!modeResponse.ok) throw new Error(modePayload.message || "Unable to load admission modes.");
      const modeOptions = Array.isArray(modePayload.data) ? modePayload.data as AdmissionMode[] : [];
      if ((normalizedEnrollment.startsWith("ME") || normalizedEnrollment.startsWith("MT")) &&
          !modeOptions.some(item => /regular/i.test(item.mode_name))) {
        modeOptions.push({
          id: result.admissionModeId || "regular",
          mode_code: "F",
          mode_name: result.admissionMode || "Regular",
          entry_semester: 1,
        });
      }
      setAdmissionModes(modeOptions);
      if (modeOptions.length && !modeOptions.some(item => item.mode_name === (result.admissionMode || ""))) {
        setConfirmedAdmissionMode(modeOptions[0].mode_name);
      }

      if (!result.recognized || result.requiresConfirmation) {
        setCurriculumId(requestedCurriculumId || "");
        setPredictionConfirmed(null);
        setError(result.message || "Some academic details need manual confirmation.");
        return;
      }
      if (!result.programId || !result.branchId || !result.curriculumId || !result.expected) {
        setError("Programme, branch, curriculum or academic calendar is unresolved. No semester prediction was generated.");
        return;
      }
      setCurriculumId(result.curriculumId);
      setPredictionConfirmed(null); setEditingPrediction(false);
      const params = new URLSearchParams({ institutionId: selected.id, programId: result.programId, branchId: result.branchId });
      let options: Curriculum[] = [];
      try {
        const curriculumResponse = await fetch(API + "/api/academic/curricula?" + params.toString());
        if (curriculumResponse.ok) {
          const curriculumPayload = await curriculumResponse.json();
          options = Array.isArray(curriculumPayload.data) ? curriculumPayload.data as Curriculum[] : [];
        }
      } catch {
        // The enrollment preview already validated the curriculum and returned its semester count.
        // A secondary directory refresh must not suppress the prediction or semester selection.
      }
      if (sequence !== previewSequence.current) return;
      const selectedOption = options.find(item => item.id === result.curriculumId) || {
        id: result.curriculumId,
        scheme_name: result.curriculumName || result.scheme || "Selected curriculum",
        scheme_id: result.schemeId,
        scheme_code: result.schemeCode,
        total_semesters: result.totalSemesters,
        configured_semesters: result.totalSemesters,
      };
      // The preview already validated this curriculum and returned its semester count.
      // Keep that authoritative result usable even if the secondary directory refresh omits the row.
      setCurricula(options.some(item => item.id === result.curriculumId) ? options : [...options, selectedOption]);

      const prediction = Number.isInteger(result.expected.expectedSemester) ? result.expected.expectedSemester : null;
      const semesterLimit = Number(result.totalSemesters || selectedOption.total_semesters || selectedOption.configured_semesters) || 0;
      const validPrediction = prediction !== null && prediction >= 1 && prediction <= semesterLimit;
      setExpectedSemester(validPrediction ? prediction : null);
      setExpectedDurationEnded(Boolean(result.expected.expectedDurationEnded));
      const nextSelection = resolveCurrentSemesterSelection(
        validPrediction ? prediction : null,
        semesterLimit,
        hasManuallySelectedSemester.current,
        selectedCurrentSemesterRef.current,
        Number(result.entrySemester || 1), result.expected.semesterType, Boolean(result.expected.expectedDurationEnded),
      );
      selectedCurrentSemesterRef.current = nextSelection;
      setSelectedCurrentSemester(nextSelection);
      if (hasManuallySelectedSemester.current && nextSelection !== selectedCurrentSemester) {
        hasManuallySelectedSemester.current = false;
      }
    } catch (e) {
      if (sequence === previewSequence.current) {
        setPreview(null); setExpectedSemester(null);
        setError(e instanceof Error ? e.message : "Unable to identify academic details.");
      }
    } finally {
      if (sequence === previewSequence.current) setPreviewBusy(false);
    }
  }

  async function searchInstitutions(value: string) {
    const sequence = ++searchSequence.current;
    if (value.trim().length < 2) { setInstitutions([]); setSearching(false); return; }
    setSearching(true);
    try {
      const response = await fetch(API + "/api/academic/institutions/search?q=" + encodeURIComponent(value.trim()));
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Institution search failed.");
      if (sequence === searchSequence.current) setInstitutions(Array.isArray(data.data) ? data.data : []);
    } catch (e) {
      if (sequence === searchSequence.current) setError(e instanceof Error ? e.message : "Institution search failed.");
    } finally {
      if (sequence === searchSequence.current) setSearching(false);
    }
  }


  function changeAdmissionMode(modeId: string) {
    setPredictionConfirmed(null);
    const mode = admissionModes.find(item => item.id === modeId);
    if (!mode) { setConfirmedAdmissionMode(""); return; }
    setConfirmedAdmissionMode(mode.mode_name);
    if (!preview?.expected || !preview.admissionYear) return;
    const sessionYear = Number(preview.expected.academicYear.slice(0, 4));
    const sessionOffset = preview.expected.semesterType === "EVEN" ? 1 : 0;
    const candidate = mode.entry_semester + (sessionYear - Number(preview.admissionYear)) * 2 + sessionOffset;
    const durationEnded = candidate > semesterCount;
    const prediction = candidate >= mode.entry_semester && candidate <= semesterCount ? candidate : null;
    setExpectedSemester(prediction);
    setExpectedDurationEnded(durationEnded);
    const previousSelection = selectedCurrentSemesterRef.current;
    const nextSelection = resolveCurrentSemesterSelection(prediction, semesterCount, hasManuallySelectedSemester.current, previousSelection, mode.entry_semester, preview.expected.semesterType, durationEnded);
    selectedCurrentSemesterRef.current = nextSelection;
    setSelectedCurrentSemester(nextSelection);
    if (hasManuallySelectedSemester.current && nextSelection !== previousSelection) {
      hasManuallySelectedSemester.current = false;
    }
  }


  async function saveProfile(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!user || !selected || !preview?.recognized || preview.requiresConfirmation || !curriculumId || !programId || !branchId) {
      setError("Fetch and verify a complete academic profile before saving."); return;
    }
    if (predictionConfirmed !== true) { setError("Please confirm the predicted academic details before continuing."); return; }
    if (!preview.admissionYear) { setError("Admission year could not be resolved from the enrollment number."); return; }
    const completed = selectedCurrentSemester === "COMPLETED";
    if (!selectedCurrentSemester || (!completed && !availableSemesters.includes(Number(selectedCurrentSemester)))) { setError("Select your current semester."); return; }
    if (academicGapYears > 0 && (!gapAcademicYearFrom || !gapAcademicYearTo || Number(gapAcademicYearTo) - Number(gapAcademicYearFrom) !== academicGapYears)) { setError("Select the academic years between which the gap occurred."); return; }
    const finalAcademicStatus: AcademicStatus = completed ? "GRADUATED" : "ENROLLED";
    setSaving(true);
    try {
      const token = await user.getIdToken();
      const existing = await fetch(API + "/api/student/profile", { headers: { Authorization: "Bearer " + token } });
      const existingData = await existing.json();
      const graduationYear = preview.admissionYear && semesterCount ? Number(preview.admissionYear) + Math.ceil((semesterCount - predictedEntrySemester + 1) / 2) : Number(preview.expected?.expectedGraduationSession?.slice(0, 4)) || null;
      const response = await fetch(API + "/api/student/profile", {
        method: existingData.profile ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({
          institutionId: selected.id, curriculumId, studentIdentifier: enrollment,
          admissionYear: Number(preview.admissionYear), currentSemesterNumber: completed ? null : Number(selectedCurrentSemester),
          admissionModeId: confirmedAdmissionMode === preview.admissionMode ? preview.admissionModeId || null : null, admissionModeName: confirmedAdmissionMode, graduationYear, targetCgpa: null,
          academicStatus: finalAcademicStatus, academicProfileConfirmed: true,
          predictedSemesterNumber: expectedSemester,
          academicGapYears,
          pendingBacklogCount: null,
          academicProfileOverrides: { programme: false, branch: branchId !== preview.branchId, curriculum: curriculumId !== preview.curriculumId, admissionMode: confirmedAdmissionMode !== preview.admissionMode, academicGapPeriod: academicGapYears > 0 ? { fromAcademicYear: Number(gapAcademicYearFrom), toAcademicYear: Number(gapAcademicYearTo) } : null },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save your academic profile.");
      const expectedReferenceSemester = expectedSemester ?? (expectedDurationEnded ? semesterCount : null);
      localStorage.setItem("gradly_student_profile", JSON.stringify({
        institutionId: selected.id, institutionName: selected.name, programId,
        programName: programs.find(item => item.id === programId)?.name || preview.programme, branchId, branchName: branches.find(item => item.id === branchId)?.name || preview.branch,
        curriculumId, semester: selectedCurrentSemester || "", enrollment, admissionYear: Number(preview.admissionYear),
        admissionMode: confirmedAdmissionMode, graduationYear, academicStatus: finalAcademicStatus,
        academicProfileConfirmed: true,
        totalSemesters: semesterCount,
        entrySemester: predictedEntrySemester,
        expectedSemester,
        expectedDurationEnded: Boolean(expectedDurationEnded),
        estimatedAcademicDelaySemesters: completed || expectedReferenceSemester === null ? null : Math.max(0, expectedReferenceSemester - Number(selectedCurrentSemester)),
        estimatedAcademicDelayYears: completed || expectedReferenceSemester === null ? null : academicGapYears,
        academicGapYears, academicGapPeriod: academicGapYears > 0 ? { fromAcademicYear: Number(gapAcademicYearFrom), toAcademicYear: Number(gapAcademicYearTo) } : null, pendingBacklogCount: null, scheme: curricula.find(item => item.id === curriculumId)?.scheme_name || preview.curriculumName || preview.scheme || "",
      }));
      localStorage.setItem("gradly_user_last_section_" + user.uid, "home");
          navigate("/dashboard", { replace: true });
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save your profile."); }
    finally { setSaving(false); }
  }

  async function submitEnrollmentGrievance(event: FormEvent) {
    event.preventDefault();
    if (!user || !selected) { setError("Select your institution before contacting our team."); return; }
    if (!grievanceReason) { setError("Select the reason that best describes the data mismatch."); return; }
    if (grievanceDescription.trim().length > 2000) { setError("Additional comments must be 2,000 characters or fewer."); return; }
    setGrievanceBusy(true); setError("");
    try {
      const token = await user.getIdToken();
      let attachmentBase64 = "";
      if (grievanceAttachment) {
        attachmentBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result.split(",")[1] || "") : reject(new Error("Unable to read the selected document."));
          reader.onerror = () => reject(new Error("Unable to read the selected document."));
          reader.readAsDataURL(grievanceAttachment);
        });
      }
      const response = await fetch(API + "/api/student/enrollment-grievances", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({
          institutionId: selected.id,
          enrollmentNumber: enrollment.trim().toUpperCase(),
          category: grievanceReason,
          description: ["Reason: " + ({ INVALID_ENROLLMENT: "Enrollment number or details are incorrect", WRONG_PROGRAMME: "Programme is incorrect", WRONG_BRANCH: "Branch or specialization is incorrect", WRONG_SCHEME: "Academic scheme is incorrect", WRONG_ADMISSION_MODE: "Admission mode is incorrect", WRONG_SEMESTER: "Predicted semester is incorrect", ALREADY_REGISTERED: "I already have an existing Gradly profile", OTHER: "Other data mismatch" } as Record<string, string>)[grievanceReason], grievanceDescription.trim() ? "Additional comment: " + grievanceDescription.trim() : ""].filter(Boolean).join("\n\n") + "\n\n" + ["Detected academic details:", "Institution: " + (selected?.name || "Not available"), "Enrollment number: " + enrollment.trim().toUpperCase(), "Programme: " + (preview?.programme || "Not available"), "Branch: " + (preview?.branch || "Not available"), "Academic scheme: " + (preview?.curriculumName || preview?.scheme || "Not available"), "Admission mode: " + (confirmedAdmissionMode || "Not available")].join("\n"),
          attachmentName: grievanceAttachment?.name || "",
          attachmentType: grievanceAttachment?.type || "",
          attachmentBase64,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to submit grievance.");
      setGrievanceReason("");
      setGrievanceDescription("");
      setGrievanceAttachment(null);
      setAppealSent(true);
      try {
        const listResponse = await fetch(API + "/api/student/enrollment-grievances", { headers: { Authorization: "Bearer " + token } });
        const listData = await listResponse.json();
        if (listResponse.ok) setGrievances(Array.isArray(listData.grievances) ? listData.grievances : []);
      } catch { /* The grievance was submitted; history can refresh on the next visit. */ }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to submit grievance."); }
    finally { setGrievanceBusy(false); }
  }

  async function submitInstitutionRequest(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!user) { setError("Sign in before requesting an institution."); return; }
    setRequestBusy(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch(API + "/api/student/institution-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ collegeName: requestName.trim(), locality: requestCity.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Your request could not be submitted.");
      setRequestSent(true);
      try {
        const trackingResponse = await fetch(API + "/api/student/institution-requests", { headers: { Authorization: "Bearer " + token } });
        const trackingData = await trackingResponse.json();
        if (trackingResponse.ok) setInstitutionRequests(Array.isArray(trackingData.requests) ? trackingData.requests : []);
      } catch { /* The request was submitted; tracking can refresh on the next visit. */ }
    } catch (e) { setError(e instanceof Error ? e.message : "Your request could not be submitted."); }
    finally { setRequestBusy(false); }
  }

  async function handleBackToLogin() {
    try { await signOut(); } finally { navigate("/", { replace: true }); }
  }

  function chooseInstitution(item: Institution) {
    setInstitutionPickerTouched(true);
    previewSequence.current += 1; setPreviewBusy(false); setSelected(item); setQuery(item.name); setInstitutions([]);
    setProgramId(""); setBranchId(""); setCurricula([]); setCurriculumId(""); setAdmissionModes([]); setSelectedCurrentSemester(""); selectedCurrentSemesterRef.current = ""; setExpectedSemester(null); setGapAcademicYearFrom(""); setGapAcademicYearTo(""); hasManuallySelectedSemester.current = false; setPreview(null);
  }

  return <main className="gradly-academic-onboarding">
    <div className="setup-page-glow setup-glow-peach" />
    <div className="setup-page-glow setup-glow-lilac" />
    <div className="setup-page-glow setup-glow-mint" />
    <div className="setup-shell">
      <header className="setup-topbar">
        <a href="/" className="setup-brand" aria-label="Gradly home"><span className="setup-brand-mark">G<span>✦</span></span><span>gradly<span className="setup-brand-dot">.</span></span></a>
        <div className="setup-topbar-right"><span className="setup-secure-pill"><i /> YOUR ACADEMIC SPACE</span><button type="button" className="setup-back-button" onClick={() => void handleBackToLogin()}><span>←</span> Back to login</button></div>
      </header>

      <section className="setup-intro">
        <div className="setup-intro-copy">
          <div className="setup-eyebrow"><span>✦</span> LET'S BUILD YOUR GRADLY PROFILE</div>
          <h1>Your journey.<br /><span>Your achievements.</span><br />Your Gradly.</h1>
          <p>A few details are all it takes. We'll use your enrollment number to find your academic programme, branch and semester — so your progress starts on the right foot.</p>
          <div className="setup-intro-benefits"><span><b>01</b> Find your institute</span><span><b>02</b> Identify your academics</span><span><b>03</b> Start tracking wins</span></div>
        </div>
        <div className="setup-visual" aria-label="Gradly academic progress illustration">
          <div className="setup-visual-halo" />
          <div className="setup-visual-star setup-star-a">✦</div><div className="setup-visual-star setup-star-b">✧</div><div className="setup-visual-star setup-star-c">✳</div>
          <div className="setup-visual-main"><div className="setup-visual-cap">✦</div><span className="setup-visual-label">YOUR NEXT CHAPTER</span><strong>Make progress<br /><em>feel rewarding.</em></strong><div className="setup-visual-progress"><i /><i /><i /><i /><i /></div><small>One step at a time ✨</small></div>
          <div className="setup-float-card setup-float-grade"><b>A+</b><span>Every win counts</span></div>
          <div className="setup-float-card setup-float-check"><b>✓</b><span>Profile setup</span></div>
        </div>
      </section>

      <section className="setup-workspace">
        <aside className="setup-side-note">
          <div className="setup-side-number">01 <span>/ 03</span></div>
          <h2>Let's get to<br /><span>know you.</span></h2>
          <p>We'll personalise your academic dashboard around your real institute and university records.</p>
          <div className="setup-step-list">
            <div className="setup-step-item is-active"><i>1</i><span><strong>Institute & identity</strong><small>Where you study</small></span></div>
            <div className={"setup-step-item" + (preview?.recognized ? " is-active" : "")}><i>2</i><span><strong>Academic details</strong><small>Programme & branch</small></span></div>
            <div className={"setup-step-item" + (predictionConfirmed === true && selectedCurrentSemester ? " is-active" : "")}><i>3</i><span><strong>Your semester</strong><small>Confirm your journey</small></span></div>
          </div>
          <div className="setup-side-quote"><span>“</span><p>Small steps today become big achievements tomorrow.</p></div>
        </aside>

        <div className="setup-card-column">
          <div className="setup-card">
            <div className="setup-card-topline"><div><span className="setup-card-kicker">ACADEMIC PROFILE SETUP</span><h2>Start with the basics<span>.</span></h2><p>Enter your details below. Gradly will take it from there.</p></div><div className="setup-card-emoji">🎓</div></div>
            <div className="setup-progress-track"><span style={{width: preview?.recognized ? (predictionConfirmed === true && selectedCurrentSemester ? "100%" : "72%") : selected ? "42%" : "16%"}} /></div>
            <div className={"setup-form-area" + (previewBusy ? " is-busy" : "")}>
              {error && <div className="academic-setup-error" role="alert"><span>!</span>{error}</div>}
              <form className="setup-form" onSubmit={saveProfile}>
          <section className="academic-setup-field-section">
            <label>Your institution</label>
            {selected ? <div className="academic-setup-institution-choice">
              <div className="academic-setup-institution-selected">
                <span className="academic-setup-institution-mark">G</span>
                <span className="academic-setup-institution-selected-copy"><strong>{selected.name}</strong><small>{selected.id === "0072cf6d-55a1-54e1-9a8c-767d8058f60a" ? "Default institution · GECA" : "Selected institution"}</small></span>
                <span className="academic-setup-institution-check">✓</span>
                <button type="button" className="academic-setup-institution-change" onClick={() => {
                  setInstitutionPickerTouched(true); previewSequence.current += 1; setPreviewBusy(false); setSelected(null); setQuery(""); setInstitutions([]); setProgramId(""); setBranchId(""); setCurricula([]); setCurriculumId(""); setSelectedCurrentSemester(""); selectedCurrentSemesterRef.current = ""; setExpectedSemester(null); hasManuallySelectedSemester.current = false; setPreview(null); setPredictionConfirmed(null); setEditingPrediction(false);
                }}>Change</button>
              </div>
            </div> : <>
              <div className="academic-setup-input-wrap">
                <input id="institution-search" value={query} onChange={e => {
                  const value = e.target.value;
                  setInstitutionPickerTouched(true);
                  previewSequence.current += 1; setPreviewBusy(false); setQuery(value); setSelected(null); setProgramId(""); setBranchId(""); setCurricula([]); setCurriculumId(""); setSelectedCurrentSemester(""); selectedCurrentSemesterRef.current = ""; setExpectedSemester(null); hasManuallySelectedSemester.current = false; setPreview(null); setPredictionConfirmed(null); setEditingPrediction(false);
                  window.clearTimeout(searchTimer.current);
                  searchTimer.current = window.setTimeout(() => void searchInstitutions(value), 250);
                }} placeholder="Choose another institution from the list" autoComplete="organization" />
                {searching && <span className="academic-setup-search-spinner" />}
              </div>
              {searching && <small className="academic-setup-helper">Loading institutions…</small>}
              {!searching && query.trim().length >= 2 && institutions.length === 0 && <small className="academic-setup-helper">No match found. You can request your institution here.</small>}
              {institutions.length > 0 && <div className="academic-setup-results" role="listbox" aria-label="Institution options">{institutions.map(item => <button type="button" role="option" aria-selected="false" key={item.id} onClick={() => chooseInstitution(item)}><span>{item.name}</span><small>{item.branches.length} academic options</small></button>)}</div>}
              <div className="academic-setup-support-actions"><button type="button" className="academic-setup-support-link" onClick={() => { setRequestSent(false); setSupportModal("institution"); }}><span className="academic-setup-support-icon">＋</span><span>Can't find your institution?</span><span className="academic-setup-support-arrow">↗</span></button></div>
            </>}
          </section>

          {selected && <section className="academic-setup-field-section enrollment-section">
            <label htmlFor="student-enrollment">Your enrollment number</label>
            <div className="academic-setup-enrollment-control">
              <input id="student-enrollment" required value={enrollment} onChange={e => { previewSequence.current += 1; setPreviewBusy(false); setEnrollment(e.target.value); setPreview(null); setProgramId(""); setBranchId(""); setCurricula([]); setCurriculumId(""); setSelectedCurrentSemester(""); setExpectedSemester(null); hasManuallySelectedSemester.current = false; setPredictionConfirmed(null); setEditingPrediction(false);  }} placeholder="e.g. BE23S06F007" autoComplete="off" />
              <button type="button" disabled={!enrollment.trim() || previewBusy} onClick={() => void fetchEnrollmentDetails()}>
                {previewBusy ? <><span className="academic-setup-button-spinner" /> Checking</> : <>Identify <span>→</span></>}
              </button>
            </div>
            <small className="academic-setup-helper">Enter it exactly as printed on your university records.</small>
            {previewBusy && <div className="academic-setup-loading"><span className="academic-setup-button-spinner" /> Identifying your academic details…</div>}
          </section>}

          {(preview?.unknown === "SCHEME" || preview?.unknown === "CURRICULUM") && !preview.recognized && <section className="academic-setup-confirmation academic-setup-manual-scheme">
            <div className="academic-setup-confirmation-heading"><h2>Confirm your academic scheme</h2><p>Gradly will not guess a curriculum for this enrollment prefix. Choose the exact scheme used by your institution.</p></div>
            <label htmlFor="manual-scheme-choice">Available curricula</label>
            <select id="manual-scheme-choice" value={curriculumId} onChange={e => { const id = e.target.value; setCurriculumId(id); if (id) void fetchEnrollmentDetails(id); }}>
              <option value="">Select the correct curriculum</option>
              {(preview.curriculumOptions || []).map(option => <option key={option.id} value={option.id}>{option.scheme_name}{option.version ? " · " + option.version : ""}</option>)}
            </select>
            {!(preview.curriculumOptions || []).length && <p>No matching curriculum records are available for this programme and branch. Ask your institution administrator to configure the curriculum.</p>}
          </section>}
          {preview?.recognized && !preview.requiresConfirmation && preview.expected && <>
            <section className="academic-setup-predicted" aria-live="polite">
              <div className="academic-setup-predicted-heading">
                <span className="academic-setup-predicted-sparkle">✦</span>
                <div><h2>Academic details identified</h2><p>Review the information Gradly identified from your enrollment.</p></div>
                <span className="academic-setup-auto-tag"><i /> AUTO-DETECTED</span>
              </div>
              <dl className="academic-setup-predicted-grid">
                <div><dt>Programme</dt><dd>{programs.find(item => item.id === programId)?.name || preview.programme || "—"}</dd></div>
                <div><dt>Branch</dt><dd>{branches.find(item => item.id === branchId)?.name || preview.branch || "—"}</dd></div>
                {enrollmentPrefix === "MT" && <div><dt>Course / Stream</dt><dd>{preview.specialization || preview.branch || "—"}</dd></div>}
                <div><dt>Admission mode</dt><dd>{confirmedAdmissionMode || "Not specified"}</dd></div>
                <div><dt>Academic scheme</dt><dd>{curricula.find(item => item.id === curriculumId)?.scheme_name || preview.curriculumName || preview.scheme || "—"}</dd></div>
              </dl>
              {predictionConfirmed === true && !editingPrediction ? <div className="academic-setup-confirmed-state"><span>✓</span><div><strong>Academic details confirmed</strong><small>You've confirmed these details for your Gradly profile.</small></div><button type="button" onClick={() => { setPredictionConfirmed(null); setEditingPrediction(true); }}>Edit</button></div> : <>
                <button type="button" className="academic-setup-support-link academic-setup-appeal-link" onClick={() => { setAppealSent(false); setSupportModal("appeal"); }}>
                <span className="academic-setup-support-icon">↗</span>
                <span>Data mismatch? Contact our team</span>
                <span className="academic-setup-support-arrow">→</span>
              </button>
              <div className="academic-setup-data-question">Is this data correct?</div>
                {!editingPrediction ? <div className="academic-setup-choice-row">
                  <button type="button" className="academic-setup-choice primary-choice" onClick={() => { setPredictionConfirmed(true); setEditingPrediction(false); setError(""); }}>✓ Yes, everything is correct</button>
                  <button type="button" className="academic-setup-choice" onClick={() => { setEditingPrediction(true); setPredictionConfirmed(null); setError(""); }}>No, I want to edit it</button>
                </div> : <div className="academic-setup-edit-fields">
                  <div><label htmlFor="edit-programme">Programme · locked from enrollment</label><input id="edit-programme" value={programs.find(item => item.id === programId)?.name || preview.programme || ""} readOnly disabled /></div>
                  <div><label htmlFor="edit-branch">Branch</label><select id="edit-branch" value={branchId} onChange={async e => {
                    const nextBranchId=e.target.value; setPredictionConfirmed(null); setBranchId(nextBranchId); setCurricula([]); setCurriculumId("");
                    const nextBranch=branches.find(item=>item.id===nextBranchId);
                    if(!selected || !nextBranch || !user) return;
                    try { const params=new URLSearchParams({institutionId:selected.id,programId:nextBranch.program_id,branchId:nextBranchId}); const response=await fetch(API+"/api/academic/curricula?"+params.toString()); const payload=await response.json(); if(!response.ok) throw new Error(payload.message||"Unable to load the selected branch curriculum."); const options=Array.isArray(payload.data)?payload.data as Curriculum[]:[]; setCurricula(options); if(options.length===1) setCurriculumId(options[0].id); } catch(e) { setError(e instanceof Error?e.message:"Unable to load curriculum options."); }
                  }}><option value="">Select branch</option>{branches.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
                  <div className="academic-setup-edit-wide"><label htmlFor="edit-scheme">Academic scheme</label><select id="edit-scheme" value={curriculumId} onChange={e => { setCurriculumId(e.target.value); setPredictionConfirmed(null); }}><option value="">Select scheme</option>{eligibleCurricula.map(item => <option key={item.id} value={item.id}>{item.scheme_name}{item.version ? " · "+item.version : ""}</option>)}</select></div>
                  <div className="academic-setup-edit-wide"><label htmlFor="edit-admission-mode">Admission mode</label><select id="edit-admission-mode" value={selectedAdmissionMode?.id || ""} onChange={e => changeAdmissionMode(e.target.value)}><option value="">Select admission mode</option>{admissionModes.map(item => <option key={item.id} value={item.id}>{item.mode_name}</option>)}</select></div>
                  <div className="academic-setup-edit-actions"><button type="button" className="academic-setup-choice" onClick={() => { setEditingPrediction(false); setPredictionConfirmed(null); }}>Cancel</button><button type="button" className="academic-setup-choice primary-choice" disabled={!programId || !branchId || !curriculumId || !confirmedAdmissionMode.trim()} onClick={() => { setPredictionConfirmed(true); setEditingPrediction(false); setError(""); }}>Confirm updated details</button></div>
                </div>}
              </>}
            <section className="academic-setup-confirmation academic-setup-journey">
              <div className="academic-setup-confirmation-heading"><h2>Your Academic Journey</h2><p>Choose the semester you are actually in. The prediction is only a comparison reference.</p></div>
              <div className="academic-setup-journey-grid">
                <div className="academic-setup-current-semester"><label htmlFor="actual-semester">Current Semester</label><select id="actual-semester" required value={selectedCurrentSemester} onChange={e => { const next = e.target.value; setSelectedCurrentSemester(next); selectedCurrentSemesterRef.current = next; hasManuallySelectedSemester.current = true; }}><option value="">Choose your current semester</option>{availableSemesters.map(number => <option key={number} value={String(number)}>Semester {number}</option>)}<option value="COMPLETED">Completed Programme</option></select></div>
                <div className="academic-setup-prediction-reference"><span>Predicted current semester</span><strong>{adjustedExpectedSemester ? "Semester " + adjustedExpectedSemester : expectedDurationEnded ? "Expected duration completed" : "Not available"}</strong><small>Based on your enrollment details and selected admission mode</small></div>
              </div>
              {selectedCurrentSemester && selectedCurrentSemester !== "COMPLETED" && <div className="academic-setup-delay">
                <div className="academic-setup-delay-metrics"><div><span>Estimated academic delay</span><strong>{adjustedExpectedSemester === null ? "Not available" : academicGapYears + (academicGapYears === 1 ? " year" : " years")}</strong></div></div>
                <p>{adjustedExpectedSemester === null ? "No expected semester is available for comparison in this session." : "Expected semester " + adjustedExpectedSemester + " is compared with your selected semester " + selectedCurrentSemester + ". Gap years are calculated automatically."}</p>
              </div>}
              {selectedCurrentSemester === "COMPLETED" && <div className="academic-setup-completed-message">✓ You selected Completed Programme. Gradly will mark your academic status as completed.</div>}
              {academicGapYears > 0 && <div className="academic-setup-gap-period">
                <div className="academic-setup-gap-period-heading"><strong>Academic gap: {academicGapYears} {academicGapYears === 1 ? "year" : "years"}</strong><span>Between which academic years did this gap occur?</span></div>
                <div className="academic-setup-gap-period-fields">
                  <label htmlFor="gap-year-from">From academic year<select id="gap-year-from" value={gapAcademicYearFrom} onChange={e => { setGapAcademicYearFrom(e.target.value); setGapAcademicYearTo(String(Number(e.target.value) + academicGapYears)); }} required><option value="">Select year</option>{academicYearOptions.filter(option => Number(option.value) + academicGapYears <= currentAcademicYearStart).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
                  <label htmlFor="gap-year-to">To academic year<select id="gap-year-to" value={gapAcademicYearTo} onChange={e => setGapAcademicYearTo(e.target.value)} required><option value="">Select year</option>{academicYearOptions.filter(option => !gapAcademicYearFrom || Number(option.value) > Number(gapAcademicYearFrom)).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
                </div>
              </div>}
            </section>

  </section>

            <button className="academic-setup-continue" type="submit" disabled={saving || previewBusy || predictionConfirmed !== true || !selectedCurrentSemester || !curriculumId}>
              {saving ? <><span className="academic-setup-button-spinner" /> Saving your profile…</> : <>Confirm &amp; Continue <span>→</span></>}
            </button>
          </>}
        </form>
            </div>
            <div className="setup-card-foot"><span>🔒 Your details are securely linked to your Gradly account.</span><span>STEP {preview?.recognized ? (predictionConfirmed === true && selectedCurrentSemester ? "3" : "2") : "1"} OF 3</span></div>
          </div>
          <div className="setup-help-row"><span>Need a hand?</span><span>We're here to help you get set up smoothly.</span><b>✦</b></div>
        </div>
      </section>

      <footer className="setup-footer"><span>© 2026 GRADLY</span><span>YOUR ACADEMIC STORY STARTS HERE <b>✦</b></span></footer>
      {supportModal && <div className="academic-setup-dialog-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSupportModal(null); }}>
        <section className="academic-setup-dialog" role="dialog" aria-modal="true" aria-labelledby="academic-support-title">
          <button type="button" className="academic-setup-dialog-close" aria-label="Close dialog" onClick={() => setSupportModal(null)}>×</button>
          <p className="academic-setup-dialog-eyebrow">{supportModal === "institution" ? "INSTITUTION DIRECTORY" : "STUDENT SUPPORT"}</p>
          <h2 id="academic-support-title">{supportModal === "institution" ? "Can't find your institution?" : "Data mismatch? Contact our team"}</h2>
          <p className="academic-setup-dialog-description">{supportModal === "institution" ? "Tell us which college or university is missing. Our team can review your request." : "Share what looks incorrect and attach a supporting document if you have one. Your enrollment number and detected academic details are included automatically."}</p>
          {supportModal === "institution" ? (requestSent ? <div className="academic-setup-request-success">✓ Institution request submitted successfully.</div> : <form onSubmit={submitInstitutionRequest}>
            <label>College or university name<input required minLength={2} maxLength={160} value={requestName} onChange={e => setRequestName(e.target.value)} placeholder="Institution name" /></label>
            <label>City or district<input required minLength={2} maxLength={160} value={requestCity} onChange={e => setRequestCity(e.target.value)} placeholder="e.g. Solapur, Maharashtra" /></label>
            <button type="submit" disabled={requestBusy}>{requestBusy ? "Submitting…" : "Send institution request"}</button>
          </form>) : (appealSent ? <div className="academic-setup-request-success">✓ Your request has been sent to our team.</div> : <form onSubmit={submitEnrollmentGrievance}>
            <div className="academic-setup-support-context">
              <span><small>INSTITUTION</small><strong>{selected?.name || "—"}</strong></span>
              <span><small>ENROLLMENT NUMBER</small><strong>{enrollment.trim().toUpperCase() || "—"}</strong></span>
              <span><small>IDENTIFIED PROGRAMME</small><strong>{preview?.programme || "—"}</strong></span>
              <span><small>IDENTIFIED BRANCH</small><strong>{preview?.branch || "—"}</strong></span>
            </div>
            <label htmlFor="academic-mismatch-reason">Select a reason<select id="academic-mismatch-reason" required value={grievanceReason} onChange={e => setGrievanceReason(e.target.value)}><option value="">Choose the issue that best matches</option><option value="INVALID_ENROLLMENT">Enrollment number or details are incorrect</option><option value="WRONG_PROGRAMME">Programme is incorrect</option><option value="WRONG_BRANCH">Branch or specialization is incorrect</option><option value="WRONG_SCHEME">Academic scheme is incorrect</option><option value="WRONG_ADMISSION_MODE">Admission mode is incorrect</option><option value="WRONG_SEMESTER">Predicted semester is incorrect</option><option value="ALREADY_REGISTERED">I already have an existing Gradly profile</option><option value="OTHER">Other data mismatch</option></select></label>
            <label htmlFor="academic-mismatch-comment">Additional comment <span>Optional</span><textarea id="academic-mismatch-comment" maxLength={2000} rows={4} value={grievanceDescription} onChange={e => setGrievanceDescription(e.target.value)} placeholder="Add any details that may help our team understand the issue…" /></label>
            <label className="academic-setup-upload-label">Supporting document <span>Optional · PDF, JPG or PNG · Up to 5 MB</span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e => {
                const file = e.target.files?.[0] || null;
                if (file && (!["application/pdf","image/jpeg","image/png"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
                  setError("Choose a PDF, JPG or PNG document up to 5 MB.");
                  e.currentTarget.value = "";
                  setGrievanceAttachment(null);
                  return;
                }
                setError("");
                setGrievanceAttachment(file);
              }} />
            </label>
            {grievanceAttachment && <div className="academic-setup-file-selected"><span>▤</span><strong>{grievanceAttachment.name}</strong><small>{(grievanceAttachment.size / 1024 / 1024).toFixed(2)} MB</small><button type="button" onClick={() => setGrievanceAttachment(null)}>Remove</button></div>}
            <button type="submit" disabled={grievanceBusy || !selected}>{grievanceBusy ? "Sending to our team…" : "Submit to our team"}</button>
            {grievances.length > 0 && <div className="academic-setup-dialog-history"><strong>Previous support requests</strong>{grievances.map(item => <article key={item.id}><span>Data mismatch request</span><small>{item.status.replace(/_/g," ")} · {new Date(item.createdAt).toLocaleDateString()}</small></article>)}</div>}
          </form>)}
          {error && <p className="academic-setup-dialog-error" role="alert">{error}</p>}
        </section>
      </div>}
    </div>
    {welcomeOpen && <div className="academic-setup-welcome-backdrop" role="presentation">
      <section className="academic-setup-welcome-card" role="dialog" aria-modal="true" aria-labelledby="academic-welcome-title">
        <div className="academic-setup-welcome-confetti" aria-hidden="true"><i>✦</i><i>✧</i><i>✳</i><i>●</i><i>✦</i></div>
        <div className="academic-setup-welcome-icon" aria-hidden="true"><span>G</span><i>✦</i></div>
        <span className="academic-setup-welcome-eyebrow">A BIG, BRIGHT WELCOME</span>
        <h2 id="academic-welcome-title">Welcome to <span>Gradly!</span></h2>
        <p>Your academic journey starts right here. Set up your academic profile so Gradly can identify your institute, programme and semester — then help you track every achievement.</p>
        <div className="academic-setup-welcome-perks"><span>🎓 Personalised profile</span><span>📊 Academic insights</span><span>🚀 Progress tracking</span></div>
        <button type="button" onClick={() => setWelcomeOpen(false)}>Set up my academic profile <span>→</span></button>
        <small>It only takes a few moments to get started.</small>
      </section>
    </div>}
  </main>;
}
