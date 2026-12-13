import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowLeft, BarChart3, BookOpen, Download, FlaskConical, RefreshCw, Search, ShieldCheck, Square, Users, WandSparkles } from "lucide-react";
import { API_BASE_URL } from "../../lib/superAdminSession";
import "./Tester.css";
import "./TesterUltraEnhancements.css";

const API = API_BASE_URL.replace(/\/+$/, "");
// GECA zero-point outcomes: D and its D1/D2/D3 variants, plus legacy F/AB tokens.
const GRADE_POINTS: Record<string, number> = { "A++": 10, "A+": 9, A: 8, "B+": 7, B: 6, "C+": 5, C: 4, D: 0, D1: 0, D2: 0, D3: 0, F: 0, AB: 0 };
const ZERO_CREDIT_MANDATORY_CODES = new Set(["INMC2001", "INMC2010"]);
// GECA official CSE NEP Sem VI credit confirmations; used only if live catalogue lookup is unavailable.
const GECA_VERIFIED_CREDIT_OVERRIDES: Record<string, number> = { CSHNC0020: 4, INMDM9006: 3 };
const AUTO_SCAN_BRANCHES = [{code:"01",name:"Civil Engineering"},{code:"02",name:"Mechanical Engineering"},{code:"03",name:"Electrical Engineering"},{code:"04",name:"Electronics & Telecommunication"},{code:"05",name:"Computer Science & Engineering"},{code:"06",name:"Information Technology"}];
const AUTO_SCAN_STORAGE_KEY = "gradly_ultra_auto_scan_checkpoint";
type AutoScanCheckpoint = { enrollments:string[]; semesters:number[]; sessions:string[]; programme:"BE"|"BT"; admissionYear:string; branches:string[]; mode:"consolidated"|"individual"; currentBranchIndex:number; rows:StudentAudit[]; updatedAt:string };
type Institution = { id: string; name: string; branches?: unknown[] };
type Preview = { recognized: boolean; requiresConfirmation?: boolean; message?: string; programme?: string; programId?: string; branch?: string; branchId?: string; curriculumId?: string; curriculumName?: string; scheme?: string; admissionYear?: number; admissionMode?: string; entrySemester?: number; totalSemesters?: number };
type ResultSession = { id: string; title: string; url: string };
type CatalogueSubject = { code?: string; name?: string; courseCode?: string; courseName?: string; credits?: number | string; semesterNumber?: number | string; courseType?: string; mandatory?: boolean };
type ResultGrade = { courseCode: string; grade: string; courseName?: string; credits?: number };
type StudentSubjectGrade = { courseCode: string; courseName: string; grade: string; credits: number | null; gradePoints: number | null };
type ResultDocument = { title: string; url: string; semester: number | null; grades: ResultGrade[] };
type SubjectFinding = { code: string; name: string; grade: string; credits: number | null; kind: "NEW" | "NAME_MISMATCH" | "CREDIT_MISMATCH" | "CODE_MISMATCH"; semester: number; document: string };
type SemesterAudit = { semester: number; sgpa: number | null; cgpa: number | null; credits: number; subjects: number; status: string; failedRemark?: boolean; hasDGrade?: boolean; incompleteRemark?: boolean; findings: SubjectFinding[]; gradeReport: StudentSubjectGrade[]; error?: string };
type StudentAudit = { enrollment: string; status: "queued" | "processing" | "completed" | "partial" | "failed"; branch: string; scheme: string; admissionMode: string; curriculumId: string; semesters: SemesterAudit[]; errors: string[]; findings: SubjectFinding[]; cgpa: number | null };
type GlobalFinding = Omit<SubjectFinding, "semester"> & { curriculumId: string; semesters: number[]; occurrences: number; enrollments: string[]; branchNames: string[] };
const normalizeCode = (value: unknown) => String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const courseCodeAliases = (value: unknown) => String(value || "").toUpperCase().split(/[\\/;,]+/).map(normalizeCode).filter(Boolean);
const catalogueCodeMatches = (candidate: unknown, code: string) => courseCodeAliases(candidate).includes(code);
const normalizeName = (value: unknown) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const uniqueEnrollments = (value: string) => [...new Set(value.split(/[\s,;]+/).map(item => item.trim().toUpperCase()).filter(Boolean))];
const csvCell = (value: unknown) => '"' + String(value ?? "").replace(/"/g, '""') + '"';
const normalizeResultSessions = (value: unknown): ResultSession[] => Array.isArray(value) ? value.filter((item: any) => item && item.id != null).map((item: any) => ({ id: String(item.id), title: String(item.title || item.name || "Untitled examination session"), url: String(item.url || "") })) : [];

export default function TesterUltraTesting() {
  const navigate = useNavigate();
  const [token, setToken] = useState("");
  const [testerId, setTesterId] = useState("Tester");
  const [institutionQuery, setInstitutionQuery] = useState("Government College of Engineering");
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [enrollmentText, setEnrollmentText] = useState("");
  const [sampleProgramme, setSampleProgramme] = useState<"BE"|"BT"|"MT"|"MC">("BE");
  const [sampleAdmissionYear, setSampleAdmissionYear] = useState("2023");
  const [sampleAdmissionMode, setSampleAdmissionMode] = useState<"F"|"S">("F");
  const [sampleBranch, setSampleBranch] = useState("01");
  const [sampleSerialStart, setSampleSerialStart] = useState("1");
  const [sampleCount, setSampleCount] = useState("10");
  const [generatedEnrollments, setGeneratedEnrollments] = useState<string[]>([]);
  const [generatorError, setGeneratorError] = useState("");
  const [scanMode, setScanMode] = useState<"manual"|"auto">("manual");
  const [autoRunMode, setAutoRunMode] = useState<"consolidated"|"individual">("consolidated");
  const [awaitingNextBranch, setAwaitingNextBranch] = useState(false);
  const [autoProgramme, setAutoProgramme] = useState<"BE"|"BT">("BT");
  const [autoAdmissionYear, setAutoAdmissionYear] = useState("2025");
  const [autoBranches, setAutoBranches] = useState<string[]>([]);
  const [autoScanCheckpoint, setAutoScanCheckpoint] = useState<AutoScanCheckpoint|null>(null);
  const [resumeAvailable, setResumeAvailable] = useState(false);

  const [sessions, setSessions] = useState<ResultSession[]>([]);
  const [selectedSessions, setSelectedSessions] = useState<string[]>([]);
  const [selectedSemesters, setSelectedSemesters] = useState<number[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [searchingInstitutions, setSearchingInstitutions] = useState(false);
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<StudentAudit[]>([]);
  const [activeTab, setActiveTab] = useState<"students" | "subjects" | "branches" | "issues">("students");
  const [setupExpanded, setSetupExpanded] = useState(true);
  const [newSubjectsOnly, setNewSubjectsOnly] = useState(true);
  const [registeredSubjectKeys, setRegisteredSubjectKeys] = useState<string[]>([]);
  const [analyticsSemester, setAnalyticsSemester] = useState(1);
  const [analyticsMetric, setAnalyticsMetric] = useState<"sgpa" | "cgpa">("sgpa");
  const [analyticsScheme, setAnalyticsScheme] = useState("ALL");
  const [analyticsAdmission, setAnalyticsAdmission] = useState("ALL");
  const [filter, setFilter] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("gradly_tester_access_token") || sessionStorage.getItem("gradly_tester_access_token") || "";
    if (!saved) { navigate("/tester/login", { replace: true }); return; }
    setToken(saved);
    const controller = new AbortController();
    fetch(API + "/api/tester/me", { headers: { Authorization: "Bearer " + saved }, signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error("Tester access is inactive. Sign in again."); return response.json(); })
      .then(data => setTesterId(data.tester?.loginId || "Tester"))
      .catch(reason => { if (!controller.signal.aborted) { setError(reason instanceof Error ? reason.message : "Unable to verify tester access."); if (/inactive/i.test(String(reason))) navigate("/tester/login", { replace: true }); } });
    return () => controller.abort();
  }, [navigate]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setLoadingSessions(true);
    fetch(API + "/api/tester/results/sessions", { headers: { Authorization: "Bearer " + token }, signal: controller.signal })
      .then(async response => { const body = await response.json(); if (!response.ok) throw new Error(body.message || "Unable to load GECA examination sessions."); return body; })
      .then(body => { const loaded = normalizeResultSessions(body.sessions); setSessions(loaded);  })
      .catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Unable to load examination sessions."); })
      .finally(() => { if (!controller.signal.aborted) setLoadingSessions(false); });
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    const query = institutionQuery.trim();
    if (query.length < 2 || institution) { setInstitutions([]); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearchingInstitutions(true);
      try {
        const response = await fetch(API + "/api/academic/institutions/search?q=" + encodeURIComponent(query), { signal: controller.signal });
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Institution search failed.");
        const matches = Array.isArray(body.data) ? body.data as Institution[] : [];
        const defaultGeca = matches.find(item => /government college of engineering/i.test(item.name) && /aurangabad|chhatrapati sambhajinagar|geca/i.test(item.name))
          || matches.find(item => /government college of engineering/i.test(item.name))
          || matches.find(item => /geca|chhatrapati sambhajinagar/i.test(item.name));
        if (!institution && defaultGeca) {
          setInstitution(defaultGeca);
          setInstitutionQuery(defaultGeca.name);
          setInstitutions([]);
        } else {
          setInstitutions(matches);
        }
      } catch (reason) { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Institution search failed."); }
      finally { if (!controller.signal.aborted) setSearchingInstitutions(false); }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [institutionQuery, institution]);

  const enrollmentList = useMemo(() => uniqueEnrollments(enrollmentText), [enrollmentText]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(AUTO_SCAN_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as AutoScanCheckpoint;
      if (!saved.mode) saved.mode="consolidated";
      if (!Number.isInteger(saved.currentBranchIndex)) saved.currentBranchIndex=0;
      if (!Array.isArray(saved.enrollments) || !Array.isArray(saved.rows) || !saved.enrollments.length) return;
      setAutoScanCheckpoint(saved);
      setRows(saved.rows.map(row => row.status === "processing" ? {...row,status:"queued"} : row));
      setAutoProgramme(saved.programme); setAutoAdmissionYear(saved.admissionYear); setAutoBranches(saved.branches);
      setSelectedSessions(saved.sessions); setSelectedSemesters(saved.semesters || []); setScanMode("auto"); setAutoRunMode(saved.mode || "consolidated");
      const currentCode=saved.branches[saved.currentBranchIndex];
      const currentRows=saved.rows.filter(row=>row.enrollment.slice(5,7)===currentCode);
      const currentFinished=currentRows.length===70&&currentRows.every(row=>row.status==="completed"||row.status==="partial"||row.status==="failed");
      setAwaitingNextBranch(saved.mode==="individual"&&currentFinished&&saved.currentBranchIndex<saved.branches.length-1);
      setResumeAvailable(saved.mode==="individual" ? currentRows.some(row=>row.status==="queued"||row.status==="processing"||row.status==="failed") : saved.rows.some(row => row.status === "queued" || row.status === "processing" || row.status === "failed"));
    } catch { localStorage.removeItem(AUTO_SCAN_STORAGE_KEY); }
  }, []);
  useEffect(() => {
    if (!autoScanCheckpoint || !rows.length || scanMode !== "auto") return;
    try { localStorage.setItem(AUTO_SCAN_STORAGE_KEY, JSON.stringify({...autoScanCheckpoint,rows,updatedAt:new Date().toISOString()})); } catch { setError("The browser could not save the full Auto Scan checkpoint. Keep this tab open until the scan finishes."); }
    const currentCode=autoScanCheckpoint.branches[autoScanCheckpoint.currentBranchIndex];
    const relevantRows=autoScanCheckpoint.mode==="individual"?rows.filter(row=>row.enrollment.slice(5,7)===currentCode):rows;
    setResumeAvailable(relevantRows.some(row => row.status === "queued" || row.status === "processing" || row.status === "failed"));
  }, [rows, autoScanCheckpoint, scanMode]);
  useEffect(() => {
    const parsed = enrollmentList.map(value => /^(BE|BT)(\d{2})([FS])(\d{2})F(\d{3})$/.exec(value)).filter(Boolean) as RegExpExecArray[];
    const onlyDse = parsed.length > 0 && parsed.length === enrollmentList.length && parsed.every(match => match[3] === "S");
    if (onlyDse) setSelectedSemesters(current => current.filter(semester => semester >= 3));
  }, [enrollmentList]);
  const supportedInstitution = Boolean(institution && /geca|aurangabad|chhatrapati sambhajinagar/i.test(institution.name));
  const duplicateCount = enrollmentText.split(/[\s,;]+/).map(item => item.trim().toUpperCase()).filter(Boolean).length - enrollmentList.length;
  const globalFindings = useMemo<GlobalFinding[]>(() => {
    const grouped = new Map<string, GlobalFinding>();
    rows.forEach(student => student.findings.forEach(item => {
      const key = [student.curriculumId, normalizeCode(item.code), item.kind].join("|");
      const existing = grouped.get(key);
      if (existing) { existing.occurrences++; if (!existing.semesters.includes(item.semester)) existing.semesters.push(item.semester); if (!existing.enrollments.includes(student.enrollment)) existing.enrollments.push(student.enrollment); if (student.branch && !existing.branchNames.includes(student.branch)) existing.branchNames.push(student.branch); }
      else { const { semester, ...rest } = item; grouped.set(key, { ...rest, curriculumId: student.curriculumId, semesters: [semester], occurrences: 1, enrollments: [student.enrollment], branchNames: student.branch ? [student.branch] : [] }); }
    }));
    return [...grouped.values()].map(item=>({...item,semesters:item.semesters.sort((a,b)=>a-b)})).sort((a,b) => b.occurrences - a.occurrences || a.name.localeCompare(b.name));
  }, [rows]);
  const completedCount = rows.filter(row => row.status === "completed" || row.status === "partial" || row.status === "failed").length;
  const successfulCount = rows.filter(row => row.status === "completed").length;
  const failedCount = rows.filter(row => row.status === "failed").length;
  async function fetchJson(url: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    headers.set("Authorization", "Bearer " + token);
    const callerSignal = init.signal;
    const timeoutMs = 180_000;
    const maxAttempts = 3;
    let lastError: Error = new Error("The audit request failed.");

    // Ultra Testing can inspect many official PDFs and Render may be cold or
    // briefly busy. Retry read-only requests with a fresh request signal;
    // never turn a transient timeout into a permanent failed student row.
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (callerSignal?.aborted) throw new DOMException("The audit was stopped.", "AbortError");
      const requestController = new AbortController();
      let timedOut = false;
      let responseFailure = false;
      let retryable = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        requestController.abort();
      }, timeoutMs);
      const abortFromCaller = () => requestController.abort();
      callerSignal?.addEventListener("abort", abortFromCaller, { once: true });

      try {
        const response = await fetch(url, { ...init, headers, signal: requestController.signal });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          responseFailure = true;
          lastError = new Error(body.message || "The audit request failed (HTTP " + response.status + ").");
          retryable = response.status === 408 || response.status === 425 ||
            response.status === 429 || response.status >= 500;
          if (!retryable || attempt === maxAttempts) throw lastError;
        } else {
          return body;
        }
      } catch (reason) {
        if (callerSignal?.aborted) throw reason;
        if (responseFailure) {
          if (!retryable || attempt === maxAttempts) throw lastError;
        } else {
          lastError = timedOut
            ? new Error("The backend did not respond within 180 seconds.")
            : reason instanceof Error ? reason : new Error("Network request failed.");
          retryable = timedOut || !(reason instanceof DOMException && reason.name === "AbortError");
          if (!retryable || attempt === maxAttempts) throw lastError;
        }
      } finally {
        window.clearTimeout(timeoutId);
        callerSignal?.removeEventListener("abort", abortFromCaller);
      }

      const delayMs = attempt === 1 ? 1_500 : 4_000;
      await new Promise<void>((resolve, reject) => {
        if (callerSignal?.aborted) {
          reject(new DOMException("The audit was stopped.", "AbortError"));
          return;
        }
        const onAbort = () => {
          window.clearTimeout(timer);
          reject(new DOMException("The audit was stopped.", "AbortError"));
        };
        const timer = window.setTimeout(() => {
          callerSignal?.removeEventListener("abort", onAbort);
          resolve();
        }, delayMs);
        callerSignal?.addEventListener("abort", onAbort, { once: true });
      });
    }
    throw lastError;
  }

  async function runAudit(options?: { enrollments?: string[]; semesters?: number[]; sessions?: string[]; sequential?: boolean; retryFailed?: boolean; allowLarge?: boolean; preserveExisting?: boolean; baseRows?: StudentAudit[]; individualBranchIndex?: number }) {
    const auditEnrollments = options?.enrollments ?? enrollmentList;
    const auditSemesters = options?.semesters ?? selectedSemesters;
    const auditSessions = options?.sessions ?? selectedSessions;
    if (!institution || !supportedInstitution || !token || !auditEnrollments.length || (!options?.allowLarge && auditEnrollments.length > 100) || !auditSessions.length || !auditSemesters.length) {
      setError("Choose a supported institution, provide enrollments, and select at least one examination session and semester before starting the audit.");
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true); setError(""); setNotice("");
    const existingRows=options?.baseRows ?? rows;
    const initial: StudentAudit[] = options?.preserveExisting ? existingRows.map(row => auditEnrollments.includes(row.enrollment) ? {...row,status:"queued",errors:[]} : row) : auditEnrollments.map(enrollment => ({ enrollment, status: "queued", branch: "", scheme: "", admissionMode: "", curriculumId: "", semesters: [], errors: [], findings: [], cgpa: null }));
    if (options?.preserveExisting) auditEnrollments.forEach(enrollment => { if (!initial.some(row => row.enrollment === enrollment)) initial.push({ enrollment, status:"queued", branch:"", scheme:"", admissionMode:"", curriculumId:"", semesters:[], errors:[], findings:[], cgpa:null }); });
    setRows(initial);
    const catalogueCache = new Map<string, Promise<CatalogueSubject[]>>();
    const registryCache = new Map<string, Promise<CatalogueSubject[]>>();
    const getCatalogue = (curriculumId: string, entrySemester: number) => {
      // includeAllSemesters/includeAllBranches makes this response reusable
      // across regular and DSE students resolved to the same curriculum.
      const key = curriculumId;
      if (!catalogueCache.has(key)) catalogueCache.set(key, fetchJson(API + "/api/academic/curricula/" + encodeURIComponent(curriculumId) + "/semesters/" + entrySemester + "/subjects?includeAllBranches=true&includeAllSemesters=true", { signal: controller.signal }).then(body => Array.isArray(body.data) ? body.data : []));
      return catalogueCache.get(key)!;
    };
    let queue = [...auditEnrollments];
    let cursor = 0;
    const failedEnrollments: string[] = [];
    const worker = async () => {
      while (cursor < queue.length && !controller.signal.aborted) {
        const enrollment = queue[cursor++];
        setRows(current => current.map(row=>row.enrollment===enrollment?{...row,status:"processing"}:row));
        try {
          const previewBody = await fetchJson(API + "/api/tester/enrollment/preview", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ institutionId: institution.id, enrollmentNumber: enrollment }), signal:controller.signal });
          const preview = previewBody.data as Preview;
          if (!preview?.recognized || preview.requiresConfirmation || !preview.curriculumId) throw new Error(preview?.message || "Enrollment could not be confidently resolved to a curriculum.");
          const entrySemester = Math.max(1, Number(preview.entrySemester || 1));
          const catalogue = await getCatalogue(preview.curriculumId, entrySemester);
          const semesterAudits: SemesterAudit[] = [];
          const allFindings: SubjectFinding[] = [];
          const allErrors: string[] = [];
          let cumulativeWeighted = 0;
          let cumulativeCredits = 0;
          let cumulativeComplete = true;
          const applicableSemesters = [...auditSemesters].filter(value=>value>=entrySemester && value<=Number(preview.totalSemesters||8)).sort((a,b)=>a-b);
          const publishProgress = () => setRows(current => current.map(row=>row.enrollment===enrollment?{
            ...row, status:"processing", branch:preview.branch||"Unknown",
            scheme:preview.scheme||preview.curriculumName||"Unknown",
            admissionMode:preview.admissionMode||"Unknown", curriculumId:preview.curriculumId||"",
            semesters:[...semesterAudits], errors:[...allErrors], findings:[...allFindings],
            cgpa:cumulativeComplete&&cumulativeCredits>0?cumulativeWeighted/cumulativeCredits:null,
          }:row));
          let expectedSemester = entrySemester;
          for (const semester of applicableSemesters) {
            if (semester !== expectedSemester) cumulativeComplete = false;
            expectedSemester = semester + 1;
            if (controller.signal.aborted) break;
            let found: ResultDocument | null = null;
            let semesterError = "";
            for (const sessionId of auditSessions) {
              const session = sessions.find(item=>item.id===sessionId);
              if (!session) continue;
              try {
                const matchBody = await fetchJson(API + "/api/tester/results/sessions/" + encodeURIComponent(session.id) + "/match", {
                  method:"POST", headers:{"Content-Type":"application/json"},
                  body:JSON.stringify({ enrollmentNumber: enrollment, selectedSemester: semester }),
                  signal:controller.signal,
                });
                const docs = Array.isArray(matchBody.matches) ? matchBody.matches as ResultDocument[] : [];
                // GECA NEP publications can split one student's semester result
                // across several official PDFs (often one subject per PDF).
                // Never take only the first matching PDF: merge every matching
                // document for this semester before calculating SGPA/reporting.
                const semesterDocs = docs.filter(document =>
                  Number(document.semester) === semester &&
                  Array.isArray(document.grades) &&
                  document.grades.length > 0
                );
                const mergedGrades = new Map<string, ResultGrade>();
                for (const document of semesterDocs) {
                  for (const gradeRow of document.grades) {
                    const code = normalizeCode(gradeRow.courseCode);
                    if (!code) continue;
                    const previous = mergedGrades.get(code);
                    const nextGrade = String(gradeRow.grade || "").trim();
                    const previousGrade = String(previous?.grade || "").trim();
                    if (!previous || (!previousGrade && nextGrade)) {
                      mergedGrades.set(code, { ...gradeRow, courseCode: gradeRow.courseCode.trim() });
                    } else if (!previous.courseName && gradeRow.courseName) {
                      mergedGrades.set(code, { ...previous, courseName: gradeRow.courseName });
                    }
                  }
                }
                const match: ResultDocument | null = mergedGrades.size ? {
                  title: [...new Set(semesterDocs.map(document => document.title))].join(" + "),
                  url: semesterDocs[0].url,
                  semester,
                  grades: [...mergedGrades.values()],
                } : null;
                if (matchBody.scanIncomplete || Number(matchBody.parseFailures || 0) > 0) semesterError = "Result scan diagnostics: " + Number(matchBody.documentsScanned || 0) + " PDFs scanned, " + Number(matchBody.parseFailures || 0) + " parse failures, " + Number(matchBody.downloadFailures || 0) + " download failures.";
                else if (Number(matchBody.enrollmentHits) > 0 && !match) semesterError = "Enrollment was found in a PDF, but its subject grades could not be parsed.";
                if (match) { found = match; break; }
              } catch (reason) {
                const message = reason instanceof Error ? reason.message : "Result fetch failed.";
                semesterError = message;
                if (controller.signal.aborted) break;
              }
            }
            if (!found) {
              const unavailable = semesterError.includes("unavailable only for Semester II");
              const issue = semesterError || "No matching result was found in the selected examination sessions.";
              allErrors.push("Semester " + semester + ": " + issue);
              cumulativeComplete = false;
              semesterAudits.push({ semester, sgpa:null, cgpa:null, credits:0, subjects:0, status:unavailable?"MANUAL ONLY":"NOT FOUND", findings:[], gradeReport:[], error:issue });
              publishProgress();
              continue;
            }
            const resultCodes = [...new Set(found.grades.map(row=>normalizeCode(row.courseCode)).filter(Boolean))];
            let sharedRegistry: CatalogueSubject[] = [];
            try {
              const registryKey = preview.curriculumId + ":" + [...resultCodes].sort().join(",");
              if (!registryCache.has(registryKey)) registryCache.set(registryKey,
                fetchJson(API + "/api/tester/results/discovered-subjects?curriculumId=" + encodeURIComponent(preview.curriculumId) + "&codes=" + encodeURIComponent(resultCodes.join(",")), { signal:controller.signal })
                  .then(body => Array.isArray(body.data) ? body.data as CatalogueSubject[] : []));
              sharedRegistry = await registryCache.get(registryKey)!;
            } catch (reason) {
              if (controller.signal.aborted) throw reason;
              allErrors.push("Semester " + semester + ": institution-wide subject catalogue could not be checked; curriculum-only comparison was used.");
            }
            const findings: SubjectFinding[] = [];
            const gradeReport: StudentSubjectGrade[] = [];
            const incompleteRows: string[] = [];
            let failedRemark = false;
            let hasDGrade = false;
            let weighted = 0, credits = 0, incomplete = false;
            for (const resultRow of found.grades) {
              const code = normalizeCode(resultRow.courseCode);
              if (!code) continue;
              const curriculumCodeRow = catalogue.find(item=>catalogueCodeMatches(item.code,code));
              const sharedCodeRow = sharedRegistry.find(item=>catalogueCodeMatches(item.code ?? item.courseCode,code));
              const nameMatchedRow = !curriculumCodeRow && !sharedCodeRow && resultRow.courseName ? catalogue.find(item=>normalizeName(item.name)===normalizeName(resultRow.courseName)) : undefined;
              const catalogueRow = curriculumCodeRow || sharedCodeRow || nameMatchedRow;
              const grade = String(resultRow.grade || "").trim().toUpperCase();
              if (/^D(?:[123])?$/.test(grade)) hasDGrade = true;
              const zeroCreditMandatory = ZERO_CREDIT_MANDATORY_CODES.has(code);
              // Prefer a positive, authoritative credit mapping. A stale zero-credit
              // placeholder in one branch must not mask a valid shared-registry value.
              const creditCandidates = [curriculumCodeRow?.credits, sharedCodeRow?.credits, nameMatchedRow?.credits, resultRow.credits]
                .map(value => value == null || value === "" ? Number.NaN : Number(value));
              const mappedCredits = creditCandidates.find(value => Number.isFinite(value) && value > 0);
              // The official GECA confirmations are a last-resort fallback, never overriding live curriculum data.
              const verifiedFallbackCredits = GECA_VERIFIED_CREDIT_OVERRIDES[code];
              const rowCredits = zeroCreditMandatory ? 0 : mappedCredits ?? verifiedFallbackCredits ?? 0;
              // A dash in an optional curriculum subject means the student did not select that elective/minor.
              // It is not a missing grade and must not withhold an otherwise valid SGPA.
              if (grade === "-" && curriculumCodeRow?.mandatory === false) continue;
              if (!catalogueRow && !zeroCreditMandatory) findings.push({ code:resultRow.courseCode, name:resultRow.courseName || resultRow.courseCode, grade, credits:rowCredits>0?rowCredits:null, kind:"NEW", semester, document:found.title });
              else if (catalogueRow) {
                if (nameMatchedRow) findings.push({ code:resultRow.courseCode, name:resultRow.courseName || String(nameMatchedRow.name || resultRow.courseCode), grade, credits:rowCredits>0?rowCredits:null, kind:"CODE_MISMATCH", semester, document:found.title });
                if ((curriculumCodeRow || sharedCodeRow) && resultRow.courseName && (catalogueRow.name || catalogueRow.courseName) && normalizeName(resultRow.courseName)!==normalizeName(catalogueRow.name ?? catalogueRow.courseName)) findings.push({ code:resultRow.courseCode, name:resultRow.courseName, grade, credits:rowCredits>0?rowCredits:null, kind:"NAME_MISMATCH", semester, document:found.title });
                if (Number.isFinite(Number(resultRow.credits)) && Number(resultRow.credits)>0 && Number(catalogueRow.credits)>0 && Number(resultRow.credits)!==Number(catalogueRow.credits)) findings.push({ code:resultRow.courseCode, name:resultRow.courseName || catalogueRow.name || catalogueRow.courseName || resultRow.courseCode, grade, credits:rowCredits, kind:"CREDIT_MISMATCH", semester, document:found.title });
                if (curriculumCodeRow && sharedCodeRow && Number(curriculumCodeRow.credits)>0 && Number(sharedCodeRow.credits)>0 && Number(curriculumCodeRow.credits)!==Number(sharedCodeRow.credits)) findings.push({ code:resultRow.courseCode, name:String(curriculumCodeRow.name || resultRow.courseName || resultRow.courseCode), grade, credits:Number(sharedCodeRow.credits), kind:"CREDIT_MISMATCH", semester, document:found.title });
              }
              const points = GRADE_POINTS[grade];
              gradeReport.push({ courseCode: resultRow.courseCode, courseName: resultRow.courseName || resultRow.courseCode, grade: grade || "—", credits: rowCredits > 0 ? rowCredits : zeroCreditMandatory ? 0 : null, gradePoints: points === undefined ? null : points });
              // Environmental Studies is a valid zero-credit mandatory course;
              // it contributes neither numerator nor denominator and cannot block SGPA.
              if (zeroCreditMandatory) continue;
              if (!Number.isFinite(rowCredits) || rowCredits<=0) incompleteRows.push(code + " (credit mapping)");
              if (points===undefined) incompleteRows.push(code + " (grade " + (grade || "missing") + ")");
              if (!Number.isFinite(rowCredits) || rowCredits<=0 || points===undefined) { incomplete=true; continue; }
              credits += rowCredits; weighted += rowCredits*points;
            }
            // Compare the parsed result with mandatory catalogue subjects for this semester.
            // A subject absent from the PDF grade rows is incomplete, not a failed grade.
            const parsedCodes = new Set(found.grades.map(row=>normalizeCode(row.courseCode)).filter(Boolean));
            const expectedSubjects = catalogue.filter(item=>Number(item.semesterNumber)===semester && item.mandatory!==false);
            for (const expected of expectedSubjects) {
              const expectedCode = normalizeCode(expected.code ?? expected.courseCode);
              if (!expectedCode || parsedCodes.has(expectedCode) || ZERO_CREDIT_MANDATORY_CODES.has(expectedCode)) continue;
              const expectedCredits = Number(expected.credits);
              const validCredits = Number.isFinite(expectedCredits) && expectedCredits>0 ? expectedCredits : null;
              gradeReport.push({ courseCode:String(expected.code ?? expected.courseCode), courseName:String(expected.name ?? expected.courseName ?? expected.code ?? expected.courseCode), grade:"—", credits:validCredits, gradePoints:null });
              incompleteRows.push(expectedCode + " (grade missing)");
              incomplete = true;
            }
            // Always calculate a provisional SGPA from subjects with both a valid
            // grade and a positive credit value. Missing/unmapped subjects are
            // excluded from the calculation and keep the semester marked incomplete.
            const sgpa = credits>0 ? weighted/credits : null;
            if (sgpa!==null) { cumulativeWeighted+=weighted; cumulativeCredits+=credits; }
            if (incomplete || sgpa===null) cumulativeComplete=false;
            const cgpa = cumulativeComplete && cumulativeCredits>0 ? cumulativeWeighted/cumulativeCredits : null;
            allFindings.push(...findings);
            const incompleteRemark = incomplete || sgpa===null;
            const incompleteMessage = incompleteRows.length
              ? (sgpa===null ? "SGPA unavailable; no fully graded, credit-mapped subjects were available. " : "Provisional SGPA calculated from available graded subjects. ") + "Incomplete: " + [...new Set(incompleteRows)].join(", ") + "."
              : sgpa===null ? "SGPA unavailable because no graded subjects with valid credits were found." : undefined;
            semesterAudits.push({ semester, sgpa, cgpa, credits, subjects:gradeReport.length, status:incompleteRemark?"INCOMPLETE":"VERIFIED", failedRemark, hasDGrade, incompleteRemark, findings, gradeReport, error:incompleteMessage });
            publishProgress();
          }
          const hasAnyResult = semesterAudits.some(item=>item.status==="VERIFIED" || item.status==="INCOMPLETE");
          const status: StudentAudit["status"] = semesterAudits.length>0 && semesterAudits.every(item=>item.status==="VERIFIED") && allErrors.length===0 ? "completed" : hasAnyResult ? "partial" : "failed";
          if(status==="failed") failedEnrollments.push(enrollment);
          setRows(current => current.map(row=>row.enrollment===enrollment?{...row,status,branch:preview.branch||"Unknown",scheme:preview.scheme||preview.curriculumName||"Unknown",admissionMode:preview.admissionMode||"Unknown",curriculumId:preview.curriculumId||"",semesters:semesterAudits,errors:allErrors,findings:allFindings,cgpa:cumulativeComplete&&cumulativeCredits>0?cumulativeWeighted/cumulativeCredits:null}:row));
        } catch (reason) {
          if (controller.signal.aborted) break;
          const message = reason instanceof Error ? reason.message : "Unexpected enrollment audit failure.";
          setRows(current => current.map(row=>row.enrollment===enrollment?{...row,status:"failed",errors:[message]}:row));
          failedEnrollments.push(enrollment);
        }
      }
    };
    try {
      // Keep two student workflows active. This preserves useful throughput
      // while avoiding a burst of simultaneous Render/GECA archive scans that
      // can starve profile resolution and trigger cascading timeouts.
      await Promise.all(Array.from({length:options?.sequential?1:Math.min(2,queue.length)},()=>worker()));
      if (!controller.signal.aborted && options?.retryFailed && failedEnrollments.length) {
        queue = [...new Set(failedEnrollments)]; failedEnrollments.length = 0; cursor = 0;
        const retrySet = new Set(queue);
        setRows(current => current.map(row => retrySet.has(row.enrollment) ? {...row,status:"queued",errors:[]} : row));
        await Promise.all(Array.from({length:options?.sequential?1:Math.min(2,queue.length)},()=>worker()));
      }
      if (controller.signal.aborted) { setRows(current=>current.map(row=>row.status==="processing"?{...row,status:"queued"}:row)); setNotice("Batch stopped. Completed student reports have been retained in this workspace; unprocessed enrollments remain queued."); }
      else if(options?.individualBranchIndex!==undefined){
        const branchCode=autoScanCheckpoint?.branches[options.individualBranchIndex] || autoBranches[options.individualBranchIndex];
        const branchName=AUTO_SCAN_BRANCHES.find(item=>item.code===branchCode)?.name || "Selected branch";
        const isLast=options.individualBranchIndex>=autoBranches.length-1;
        setAwaitingNextBranch(!isLast);
        setNotice(isLast ? branchName+" scan finished. All selected branches have been processed." : branchName+" scan finished. Review its report, then choose whether to continue to the next branch.");
      } else setNotice("Consolidated scan finished. Review the combined report and branch-wise analytics below.");
    } finally {
      abortRef.current = null;
      setRunning(false);
      if(options?.individualBranchIndex!==undefined && !controller.signal.aborted){
        const nextIndex=options.individualBranchIndex;
        setAutoScanCheckpoint(current=>current?{...current,currentBranchIndex:nextIndex,updatedAt:new Date().toISOString()}:current);
      }
    }
  }

  function toggleAutoBranch(code:string) {
    setAutoBranches(current => current.includes(code) ? current.filter(item=>item!==code) : [...current,code]);
  }
  function moveAutoBranch(code:string,direction:-1|1) {
    setAutoBranches(current => { const index=current.indexOf(code), target=index+direction; if(index<0||target<0||target>=current.length)return current; const next=[...current]; [next[index],next[target]]=[next[target],next[index]]; return next; });
  }
  function buildAutoEnrollments() {
    const year=Number(autoAdmissionYear);
    if(!/^\d{4}$/.test(autoAdmissionYear)||year<2000||year>2098) throw new Error("Enter a valid admission year. The DSE cohort uses the following year.");
    if(autoProgramme==="BE"&&year!==2023) throw new Error("GECA New CBCS BE auto-scanning is currently supported for the 2023 regular cohort. Choose B.Tech (NEP) for other admission years.");
    if(!autoBranches.length) throw new Error("Select at least one branch and arrange its scan order.");
    const enrollment:string[]=[];
    for(const branch of autoBranches){
      for(let serial=1;serial<=60;serial++) enrollment.push(autoProgramme+String(year).slice(-2)+"F"+branch+"F"+String(serial).padStart(3,"0"));
      const dseYear=autoProgramme==="BE"?year:year+1;
      for(let serial=1;serial<=10;serial++) enrollment.push(autoProgramme+String(dseYear).slice(-2)+"S"+branch+"F"+String(serial).padStart(3,"0"));
    }
    return enrollment;
  }
  async function startAutoScan() {
    setError("");
    if(!institution||!supportedInstitution||!token){setError("Select GECA and verify tester access before starting Auto Scan.");return;}
    if(!selectedSessions.length){setError("Select at least one official examination session before starting Auto Scan.");return;}
    if(!selectedSemesters.length){setError("Select at least one semester to scan. Auto Scan will only retrieve the semesters you choose.");return;}
    let enrollments:string[];
    try { enrollments=buildAutoEnrollments(); } catch(reason) { setError(reason instanceof Error?reason.message:"Unable to generate the Auto Scan enrollment sequence.");return; }
    const checkpoint:AutoScanCheckpoint={enrollments,semesters:[...selectedSemesters],sessions:[...selectedSessions],programme:autoProgramme,admissionYear:autoAdmissionYear,branches:[...autoBranches],mode:autoRunMode,currentBranchIndex:0,rows:enrollments.map(enrollment=>({enrollment,status:"queued",branch:"",scheme:"",admissionMode:"",curriculumId:"",semesters:[],errors:[],findings:[],cgpa:null})),updatedAt:new Date().toISOString()};
    setAutoScanCheckpoint(checkpoint); setResumeAvailable(false); setAwaitingNextBranch(false); setRows(checkpoint.rows); setActiveTab("students"); setSetupExpanded(false); setScanMode("auto"); setNewSubjectsOnly(true);
    const firstBranchEnrollments=autoRunMode==="individual"?enrollments.filter(value=>value.slice(5,7)===autoBranches[0]):enrollments;
    void runAudit({enrollments:firstBranchEnrollments,semesters:checkpoint.semesters,sessions:checkpoint.sessions,sequential:true,retryFailed:true,allowLarge:true,preserveExisting:true,baseRows:checkpoint.rows,individualBranchIndex:autoRunMode==="individual"?0:undefined});
  }
  function resumeAutoScan() {
    if(!autoScanCheckpoint||running)return;
    let latest=autoScanCheckpoint;
    try { const raw=localStorage.getItem(AUTO_SCAN_STORAGE_KEY); if(raw) latest=JSON.parse(raw) as AutoScanCheckpoint; } catch { /* use the in-memory checkpoint */ }
    const currentBranch=latest.branches[latest.currentBranchIndex];
    const scope=latest.mode==="individual"?latest.enrollments.filter(enrollment=>enrollment.slice(5,7)===currentBranch):latest.enrollments;
    const done=new Set(latest.rows.filter(row=>row.status==="completed"||row.status==="partial").map(row=>row.enrollment));
    const pending=scope.filter(enrollment=>!done.has(enrollment));
    if(!pending.length){setResumeAvailable(false);setAwaitingNextBranch(latest.mode==="individual"&&latest.currentBranchIndex<latest.branches.length-1);return;}
    setAwaitingNextBranch(false);
    void runAudit({enrollments:pending,semesters:latest.semesters,sessions:latest.sessions,sequential:true,retryFailed:true,allowLarge:true,preserveExisting:true,baseRows:latest.rows,individualBranchIndex:latest.mode==="individual"?latest.currentBranchIndex:undefined});
  }
  function continueNextBranch() {
    if(!autoScanCheckpoint||running||autoRunMode!=="individual")return;
    const nextIndex=autoScanCheckpoint.currentBranchIndex+1;
    if(nextIndex>=autoScanCheckpoint.branches.length){setAwaitingNextBranch(false);return;}
    const branchCode=autoScanCheckpoint.branches[nextIndex];
    const enrollments=autoScanCheckpoint.enrollments.filter(value=>value.slice(5,7)===branchCode);
    const nextCheckpoint={...autoScanCheckpoint,currentBranchIndex:nextIndex,updatedAt:new Date().toISOString()};
    setAutoScanCheckpoint(nextCheckpoint); setAwaitingNextBranch(false); setResumeAvailable(false); setActiveTab("students"); setNotice("Starting a fresh scan for "+(AUTO_SCAN_BRANCHES.find(item=>item.code===branchCode)?.name||branchCode)+".");
    void runAudit({enrollments,semesters:nextCheckpoint.semesters,sessions:nextCheckpoint.sessions,sequential:true,retryFailed:true,allowLarge:true,preserveExisting:true,baseRows:rows,individualBranchIndex:nextIndex});
  }
  function clearAutoScanCheckpoint() { localStorage.removeItem(AUTO_SCAN_STORAGE_KEY); setAutoScanCheckpoint(null); setResumeAvailable(false); setAwaitingNextBranch(false); }

  function generateSampleEnrollments() {
    setGeneratorError("");
    const year = Number(sampleAdmissionYear);
    const serialStart = Number(sampleSerialStart);
    const count = Number(sampleCount);
    if (!/^\d{4}$/.test(sampleAdmissionYear) || year < 2000 || year > 2099) { setGeneratorError("Enter a four-digit admission year between 2000 and 2099."); return; }
    if (!Number.isInteger(serialStart) || serialStart < 1 || serialStart > 999) { setGeneratorError("Starting serial must be between 001 and 999."); return; }
    if (sampleProgramme === "BE" && year !== 2023) { setGeneratorError("GECA New CBCS BE enrollment generation is limited to the 2023 admission cohort under the current identity rules. Choose B.Tech (NEP) for other cohorts."); return; }
    if (sampleProgramme === "MT" && year < 2023) { setGeneratorError("GECA M.Tech NEP enrollment numbers begin with the 2023 admission cohort."); return; }
    if ((sampleProgramme === "MC" || sampleProgramme === "MT") && sampleAdmissionMode !== "F") { setGeneratorError("M.Tech and MCA use Regular admission (F) only."); return; }
    if (!/^\d{2}$/.test(sampleBranch)) { setGeneratorError("Enter a valid two-digit branch/specialization code (00–99)."); return; }
    if (!Number.isInteger(count) || count < 1 || count > 100 || serialStart + count - 1 > 999) { setGeneratorError("Choose 1–100 samples and keep the final serial at or below 999."); return; }
    const yy = String(year).slice(-2);
    const generated = Array.from({length:count},(_,index)=>sampleProgramme+yy+sampleAdmissionMode+sampleBranch+"F"+String(serialStart+index).padStart(3,"0"));
    setGeneratedEnrollments(generated);
    setNotice("Generated "+generated.length+" illustrative sample enrollment numbers. These are synthetic test IDs, not proof of real student enrollment.");
  }

  function importGeneratedEnrollments() {
    if (!generatedEnrollments.length) return;
    const merged = uniqueEnrollments([enrollmentText.trim(),generatedEnrollments.join("\n")].filter(Boolean).join("\n"));
    if (merged.length > 100) { setGeneratorError("Import would exceed the 100-enrollment batch limit. Reduce the sample count or clear some existing IDs."); return; }
    setEnrollmentText(merged.join("\n"));
    setGeneratorError("");
    setNotice("Imported "+generatedEnrollments.length+" generated sample IDs into the Ultra Testing batch.");
  }

  async function addDiscoveredSubject(event: any, item: GlobalFinding) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const values = new FormData(form);
    const credits = Number(values.get("credits"));
    const semesterNumber = Number(values.get("semesterNumber"));
    const key = item.curriculumId + "|" + normalizeCode(item.code);
    if (!Number.isFinite(credits) || credits <= 0 || credits > 30 || !Number.isInteger(semesterNumber) || semesterNumber < 1 || semesterNumber > 12) {
      setError("Enter valid credits and semester details before adding this subject.");
      return;
    }
    try {
      await fetchJson(API + "/api/tester/results/discovered-subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ curriculumId: item.curriculumId, courseCode: item.code, courseName: item.name, courseCategory: "UNCLASSIFIED", credits, semesterNumber }),
      });
      setRegisteredSubjectKeys(current => current.includes(key) ? current : [...current, key]);
      setNotice(item.code + " was registered in the shared discovered-subject registry.");
      form.reset();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to add the discovered subject.");
    }
  }

  function stopAudit() { abortRef.current?.abort(); }
  function toggleSemester(value:number) { setSelectedSemesters(current=>current.includes(value)?current.filter(item=>item!==value):[...current,value].sort((a,b)=>a-b)); }
  function toggleSession(id:string) { setSelectedSessions(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id]); }

  function exportCsv() {
    const lines = [["Enrollment","Branch","Scheme","Semester","SGPA","Cumulative CGPA","Credits","Status","Issue"]];
    rows.forEach(row => {
      if (!row.semesters.length) lines.push([row.enrollment,row.branch,row.scheme,"","","","",""+row.status,row.errors.join(" | ")]);
      row.semesters.forEach(sem=>lines.push([row.enrollment,row.branch,row.scheme,String(sem.semester),sem.sgpa===null?"":sem.sgpa.toFixed(3),sem.cgpa===null?"":sem.cgpa.toFixed(3),String(sem.credits),sem.status,sem.error||""]));
    });
    const csv = lines.map(line=>line.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([csv],{type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href=url; anchor.download="gradly-ultra-audit.csv"; anchor.click(); URL.revokeObjectURL(url);
  }


  // Keep the input cohort ordered by the same fixed enrollment-number positions
  // used by the academic identity decoder: prefix, YY, F/S, branch, fixed F, serial.
  const enrollmentSortParts = (value: string) => {
    const match = /^(BE|BT|MC|ME|MT)(\d{2})([FS])(\d{2})F(\d{3})$/.exec(value);
    if (!match) return { scheme: 9, prefix: "ZZ", year: 9999, mode: "Z", branch: "ZZ", serial: 9999 };
    const scheme = match[1] === "BE" || match[1] === "ME" ? 0
      : match[1] === "BT" || match[1] === "MT" ? 1 : 2;
    return { scheme, prefix: match[1], year: 2000 + Number(match[2]), mode: match[3], branch: match[4], serial: Number(match[5]) };
  };
  const sortedEnrollmentList = useMemo(() => [...enrollmentList].sort((a,b) => {
    const left=enrollmentSortParts(a), right=enrollmentSortParts(b);
    return left.scheme-right.scheme || left.prefix.localeCompare(right.prefix) || left.year-right.year ||
      left.branch.localeCompare(right.branch) || left.mode.localeCompare(right.mode) || left.serial-right.serial || a.localeCompare(b);
  }), [enrollmentList]);
  const enrollmentSchemeCounts = useMemo(() => sortedEnrollmentList.reduce((counts,value) => {
    const prefix=value.slice(0,2);
    const label=prefix==="BE"||prefix==="ME"?"New CBCS":prefix==="BT"||prefix==="MT"?"NEP":"Other / verify";
    counts[label]=(counts[label]||0)+1; return counts;
  }, {} as Record<string,number>), [sortedEnrollmentList]);
  const visibleRows = useMemo(() => rows
    .filter(row => !filter.trim() || [row.enrollment,row.branch,row.scheme,row.admissionMode].some(value => String(value||"").toLowerCase().includes(filter.trim().toLowerCase())))
    .sort((a,b) => {
      const left=enrollmentSortParts(a.enrollment), right=enrollmentSortParts(b.enrollment);
      return left.scheme-right.scheme || left.prefix.localeCompare(right.prefix) || left.year-right.year ||
        left.branch.localeCompare(right.branch) || left.mode.localeCompare(right.mode) || left.serial-right.serial || a.enrollment.localeCompare(b.enrollment);
    }), [rows,filter]);

  const schemeOptions=[...new Set(rows.map(row=>row.scheme).filter(Boolean))].sort();
  const analyticsRows=rows.filter(row=>(analyticsScheme==="ALL"||row.scheme===analyticsScheme)&&(analyticsAdmission==="ALL"||(analyticsAdmission==="DSE"?/direct|dse/i.test(row.admissionMode):!/direct|dse/i.test(row.admissionMode))));
  const cgpaRows=rows.filter(row=>row.cgpa!==null&&Number.isFinite(row.cgpa));
  const cgpaCohorts=new Set(cgpaRows.map(row=>row.scheme+"|"+(/direct|dse/i.test(row.admissionMode)?"DSE":"REGULAR")));
  const averageCgpa=cgpaRows.length&&cgpaCohorts.size===1?cgpaRows.reduce((sum,row)=>sum+(row.cgpa||0),0)/cgpaRows.length:null;
  const branchStats = useMemo(() => {
    const groups = new Map<string, { count:number; sum:number; min:number; max:number }>();
    analyticsRows.forEach(row=>{
      const sem=row.semesters.find(item=>item.semester===analyticsSemester);
      const value=analyticsMetric==="sgpa"?sem?.sgpa:sem?.cgpa;
      if(value===null||value===undefined||!Number.isFinite(value)) return;
      const current=groups.get(row.branch)||{count:0,sum:0,min:10,max:0};
      current.count++; current.sum+=value; current.min=Math.min(current.min,value); current.max=Math.max(current.max,value);
      groups.set(row.branch,current);
    });
    return [...groups.entries()].map(([branch,value])=>({branch,...value,average:value.sum/value.count})).sort((a,b)=>b.average-a.average);
  },[analyticsRows,analyticsSemester,analyticsMetric]);
  const selectedSemesterRows=analyticsRows.map(row=>({row,sem:row.semesters.find(item=>item.semester===analyticsSemester)}));
  const selectedSemesterValues=selectedSemesterRows.map(({sem})=>analyticsMetric==="sgpa"?sem?.sgpa:sem?.cgpa).filter((value):value is number=>value!==null&&value!==undefined&&Number.isFinite(value));
  const selectedSemesterStats=selectedSemesterValues.length?{average:selectedSemesterValues.reduce((sum,value)=>sum+value,0)/selectedSemesterValues.length,min:Math.min(...selectedSemesterValues),max:Math.max(...selectedSemesterValues),count:selectedSemesterValues.length}:null;
  const batchScoreValues=analyticsRows.flatMap(row=>row.semesters.filter(sem=>sem.status==="VERIFIED").map(sem=>analyticsMetric==="sgpa"?sem.sgpa:sem.cgpa)).filter((value):value is number=>value!==null&&value!==undefined&&Number.isFinite(value));
  const batchScoreStats=batchScoreValues.length?{average:batchScoreValues.reduce((sum,value)=>sum+value,0)/batchScoreValues.length,min:Math.min(...batchScoreValues),max:Math.max(...batchScoreValues),count:batchScoreValues.length}:null;
  const intraRows=analyticsRows.map(row=>{const sem=row.semesters.find(item=>item.semester===analyticsSemester);const value=analyticsMetric==="sgpa"?sem?.sgpa:sem?.cgpa;const branchAverage=branchStats.find(item=>item.branch===row.branch)?.average;return {enrollment:row.enrollment,branch:row.branch,value,branchAverage,delta:value===null||value===undefined||branchAverage===undefined?null:value-branchAverage};}).filter((item):item is {enrollment:string;branch:string;value:number;branchAverage:number;delta:number}=>item.value!==null&&item.value!==undefined&&item.branchAverage!==undefined&&item.delta!==null).sort((a,b)=>a.branch.localeCompare(b.branch)||b.value-a.value);
  const studentScoreRows=selectedSemesterRows.map(({row,sem})=>({enrollment:row.enrollment,branch:row.branch,scheme:row.scheme,admissionMode:row.admissionMode,sgpa:sem?.sgpa??null,cgpa:sem?.cgpa??null,credits:sem?.credits??0,subjects:sem?.subjects??0,status:sem?.status??"NOT AUDITED",issue:sem?.error||row.errors.find(detail=>detail.includes("Semester "+analyticsSemester))||""})).sort((a,b)=>(b.sgpa??-1)-(a.sgpa??-1)||a.enrollment.localeCompare(b.enrollment));
  const exportAnalyticsCsv=()=>{const lines=[["Enrollment","Branch","Scheme","Admission type","Semester","SGPA","CGPA","Credits","Subjects","Status","Issue"]];studentScoreRows.forEach(item=>lines.push([item.enrollment,item.branch,item.scheme,item.admissionMode,String(analyticsSemester),item.sgpa===null?"":item.sgpa.toFixed(3),item.cgpa===null?"":item.cgpa.toFixed(3),String(item.credits),String(item.subjects),item.status,item.issue]));const blob=new Blob([lines.map(line=>line.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download="gradly-ultra-student-analytics-semester-"+analyticsSemester+".csv";anchor.click();URL.revokeObjectURL(url);};
  const exportFindingsCsv=()=>{const lines=[["Subject","Course code","Finding","Semesters","Occurrences","Branches","Affected enrollments","Source document"]];globalFindings.forEach(item=>lines.push([item.name,item.code,item.kind,item.semesters.join("; "),String(item.occurrences),item.branchNames.join("; "),item.enrollments.join("; "),item.document]));const blob=new Blob([lines.map(line=>line.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download="gradly-ultra-subject-findings.csv";anchor.click();URL.revokeObjectURL(url);};
  const issueMap=new Map<string,{enrollment:string;branch:string;semester:string;severity:string;detail:string}>();
  rows.forEach(student=>{
    student.errors.forEach(raw=>{
      const match=raw.match(/^Semester\s+(\d+)\s*:\s*(.*)$/i);
      const semester=match?.[1]||"—";
      const detail=match?.[2]||raw;
      const severity=/failed|incomplete|parse|could not/i.test(detail)?"HIGH":"MEDIUM";
      issueMap.set([student.enrollment,semester,detail.toLowerCase()].join("|"),{enrollment:student.enrollment,branch:student.branch,semester,severity,detail});
    });
    student.semesters.filter(sem=>Boolean(sem.error)).forEach(sem=>{
      const detail=sem.error||sem.status;
      const key=[student.enrollment,String(sem.semester),detail.toLowerCase()].join("|");
      const severity=sem.status==="MANUAL ONLY"?"INFO":/failed|incomplete|parse|could not/i.test(detail)?"HIGH":"MEDIUM";
      if(!issueMap.has(key)) issueMap.set(key,{enrollment:student.enrollment,branch:student.branch,semester:String(sem.semester),severity,detail});
    });
  });
  const issueRows=[...issueMap.values()];
  const issueCount = issueRows.length + rows.reduce((sum,row)=>sum+row.findings.length,0);
  const activeAutoBranchCode=autoScanCheckpoint?.branches[autoScanCheckpoint.currentBranchIndex] || autoBranches[0] || "";
  const activeAutoBranchName=AUTO_SCAN_BRANCHES.find(item=>item.code===activeAutoBranchCode)?.name || activeAutoBranchCode;
  const activeAutoBranchRows=rows.filter(row=>row.enrollment.slice(5,7)===activeAutoBranchCode);
  const activeAutoBranchDone=activeAutoBranchRows.filter(row=>row.status==="completed"||row.status==="partial"||row.status==="failed").length;
  const activeAutoBranchFailed=activeAutoBranchRows.filter(row=>row.status==="failed").length;

  return <main className="tester-ultra-page">
    <header className="tester-ultra-header"><button type="button" onClick={()=>navigate("/tester/mode")}><ArrowLeft size={17}/> Testing modes</button><div className="tester-ultra-brand"><span>G</span><div>GRADLY <small>ULTRA TESTING</small></div></div><div className="tester-ultra-user"><span><i/> {testerId}</span><button type="button" onClick={()=>{localStorage.removeItem("gradly_tester_access_token");sessionStorage.removeItem("gradly_tester_access_token");navigate("/tester/login");}}>Sign out</button></div></header>
    <section className="tester-ultra-main">
      <div className="tester-ultra-hero"><div><span className="tester-ultra-eyebrow"><FlaskConical size={14}/> ACADEMIC QUALITY & ASSURANCE</span><h1>Scan smarter. Review every branch.</h1><p>Run one combined multi-branch audit, or scan branch by branch and approve each next step. Official GECA results remain read-only.</p></div><div className="tester-ultra-hero-mark"><BarChart3 size={42}/><strong>420</strong><small>AUTO SCAN · MAX 100 MANUAL</small></div></div>

      <section className={"tester-ultra-setup "+(!setupExpanded?"is-collapsed":"")}>
        <div className="tester-ultra-section-heading"><div><span>01 · CONFIGURE YOUR BATCH</span><h2>Start with your student list</h2><small>Configure once, collapse this panel when you want more room for results.</small></div><div className="tester-ultra-setup-heading-actions"><span className="tester-ultra-limit">{scanMode==="auto"?"AUTO SCAN · UP TO 420":"MAX 100 UNIQUE ENROLLMENTS"}</span><button type="button" className="tester-ultra-collapse" aria-expanded={setupExpanded} onClick={()=>setSetupExpanded(value=>!value)}>{setupExpanded?"Hide setup −":"Show setup +"}</button></div></div>
        {setupExpanded&&<>

        <div className="tester-ultra-setup-grid">
          <div className="tester-ultra-field"><label htmlFor="ultra-institution">INSTITUTION / UNIVERSITY</label><div className="tester-ultra-search"><Search size={16}/><input id="ultra-institution" value={institutionQuery} onChange={event=>{setInstitutionQuery(event.target.value);setInstitution(null);}} placeholder="Search institution…"/></div>{searchingInstitutions&&<small>Searching institutions…</small>}{!institution&&institutions.length>0&&<div className="tester-ultra-institution-results">{institutions.slice(0,8).map(item=><button type="button" key={item.id} onClick={()=>{setInstitution(item);setInstitutionQuery(item.name);setInstitutions([]);}}>{item.name}</button>)}</div>}{institution&&<div className="tester-ultra-selected-institution"><span>{institution.name}</span><button type="button" onClick={()=>{setInstitution(null);setInstitutionQuery("");}}>Change</button></div>}{institution&&!supportedInstitution&&<small className="tester-ultra-inline-warning">Official result-PDF auditing is currently connected to GECA only. Choose Government College of Engineering, Chhatrapati Sambhajinagar to run this batch.</small>}{institution&&supportedInstitution&&<small className="tester-ultra-muted">GECA official result archive connected · read-only scanning</small>}</div>
          <div className="tester-ultra-mode-switch" role="group" aria-label="Scan mode"><button type="button" className={scanMode==="manual"?"active":""} onClick={()=>setScanMode("manual")}>Manual Scan</button><button type="button" className={scanMode==="auto"?"active":""} onClick={()=>setScanMode("auto")}>Branch Scanning</button></div>
          {scanMode==="auto"&&<div className="tester-ultra-auto-panel">
            <div className="tester-ultra-auto-heading"><div><span>SMART BRANCH SCANNER</span><strong>Choose how your selected branches should be processed</strong><small>Each branch contains 60 Regular + 10 DSE enrollment IDs. Results are saved branch-wise as they arrive.</small></div><span className="tester-ultra-auto-total">{autoBranches.length*70} <small>TOTAL STUDENTS</small></span></div>
            <div className="tester-ultra-auto-modes" role="group" aria-label="Branch scan strategy"><button type="button" className={autoRunMode==="consolidated"?"selected":""} onClick={()=>setAutoRunMode("consolidated")} disabled={running}><span className="tester-ultra-auto-mode-icon">▦</span><span><b>Consolidated scanning</b><small>Scan every selected branch automatically, in order. One combined report at the end.</small><em>{autoBranches.length*70} students · no prompts between branches</em></span><i>{autoRunMode==="consolidated"?"✓":"○"}</i></button><button type="button" className={autoRunMode==="individual"?"selected":""} onClick={()=>setAutoRunMode("individual")} disabled={running}><span className="tester-ultra-auto-mode-icon">Ⅰ</span><span><b>Individual branch scanning</b><small>Scan one branch (70 students), show its report, then wait for your confirmation.</small><em>70 students per run · you control the next branch</em></span><i>{autoRunMode==="individual"?"✓":"○"}</i></button></div>
            <div className="tester-ultra-auto-config"><label>PROGRAMME<select value={autoProgramme} onChange={event=>setAutoProgramme(event.target.value as "BE"|"BT")}><option value="BT">B.Tech · NEP</option><option value="BE">BE · New CBCS</option></select></label><label>REGULAR ADMISSION YEAR<input type="number" min="2000" max="2098" value={autoAdmissionYear} onChange={event=>setAutoAdmissionYear(event.target.value)}/></label><div className="tester-ultra-auto-year-note">Regular: {autoProgramme}{autoAdmissionYear.slice(-2)} · DSE: {autoProgramme}{String(Number(autoAdmissionYear)+(autoProgramme==="BE"?0:1)).slice(-2)}</div></div>
            <div className="tester-ultra-auto-branches"><strong>SELECT BRANCHES IN SCAN ORDER</strong><div className="tester-ultra-auto-branch-grid">{AUTO_SCAN_BRANCHES.map(branch=><label key={branch.code}><input type="checkbox" checked={autoBranches.includes(branch.code)} onChange={()=>toggleAutoBranch(branch.code)}/><span>{branch.name}</span><small>{branch.code}</small></label>)}</div>{autoBranches.length>0&&<ol className="tester-ultra-auto-sequence">{autoBranches.map((code,index)=>{const branch=AUTO_SCAN_BRANCHES.find(item=>item.code===code)!;return <li key={code}><b>{index+1}</b><span>{branch.name}</span><small>{code}</small><button type="button" aria-label={"Move "+branch.name+" up"} disabled={index===0} onClick={()=>moveAutoBranch(code,-1)}>↑</button><button type="button" aria-label={"Move "+branch.name+" down"} disabled={index===autoBranches.length-1} onClick={()=>moveAutoBranch(code,1)}>↓</button></li>;})}</ol>}</div>
            <div className="tester-ultra-auto-semesters"><div><strong>SELECT SEMESTERS TO SCAN</strong><small>Choose exactly which semesters to retrieve. DSE students automatically skip semesters before their entry semester.</small></div><div className="tester-ultra-auto-semester-tools"><button type="button" disabled={running} onClick={()=>setSelectedSemesters(Array.from({length:8},(_,index)=>index+1))}>Select all</button><button type="button" disabled={running} onClick={()=>setSelectedSemesters([])}>Clear</button></div><div className="tester-ultra-semester-grid">{Array.from({length:8},(_,index)=>index+1).map(semester=><label key={semester} className={"tester-ultra-semester "+(selectedSemesters.includes(semester)?"selected":"")}><input type="checkbox" checked={selectedSemesters.includes(semester)} disabled={running} onChange={()=>toggleSemester(semester)}/><span>SEM {semester}</span></label>)}</div><small className="tester-ultra-auto-semester-count">{selectedSemesters.length?selectedSemesters.length+" semesters selected · "+selectedSemesters.map(value=>"S"+value).join(", "):"No semester selected · choose at least one to enable scanning."}</small></div>
            <div className="tester-ultra-auto-summary"><span><b>{autoBranches.length*60}</b> Regular</span><span><b>{autoBranches.length*10}</b> DSE</span><span><b>{autoBranches.length}</b> branches</span><span>{autoRunMode==="individual"?"One branch at a time · confirmation required":"All branches in one continuous run"}<span><b>{selectedSemesters.length}</b> semesters selected</span></span></div>
            <div className="tester-ultra-auto-actions">{running?<span>Scanning {autoRunMode==="individual"?activeAutoBranchName:"selected branches"} · {autoRunMode==="individual"?"this branch only":"consolidated run"}.</span>:awaitingNextBranch?<span>Branch report ready. Continue only when you are ready.</span>:<button type="button" onClick={()=>void startAutoScan()} disabled={!institution||!supportedInstitution||!token||!selectedSessions.length||!selectedSemesters.length||!autoBranches.length}><WandSparkles size={15}/> {autoRunMode==="individual"?"Scan first branch · 70 students":"Start consolidated scan · "+autoBranches.length*70+" students"} →</button>}{resumeAvailable&&!running&&!awaitingNextBranch&&<button type="button" className="tester-ultra-auto-resume" disabled={loadingSessions||!sessions.length} onClick={resumeAutoScan}>Resume current scan</button>}{autoScanCheckpoint&&<button type="button" className="tester-ultra-auto-clear" onClick={clearAutoScanCheckpoint}>Clear saved scan</button>}</div>
            {autoScanCheckpoint&&<><small className="tester-ultra-auto-checkpoint">Checkpoint saved in this browser · {rows.filter(row=>row.status==="completed"||row.status==="partial"||row.status==="failed").length} of {autoScanCheckpoint.enrollments.length} records processed. Failed and interrupted students can be resumed.</small><div className="tester-ultra-auto-progress">{autoScanCheckpoint.branches.map(code=>{const branch=AUTO_SCAN_BRANCHES.find(item=>item.code===code)!;const branchRows=rows.filter(row=>row.enrollment.slice(5,7)===code);const done=branchRows.filter(row=>row.status==="completed"||row.status==="partial"||row.status==="failed").length;const failed=branchRows.filter(row=>row.status==="failed").length;return <div key={code} className={code===activeAutoBranchCode?"current":""}><span><b>{branch.name}</b><small>{done}/70 processed{failed?" · "+failed+" failed":""}</small></span><i><em style={{width:(done/70*100)+"%"}}/></i></div>;})}</div></>}
          </div>}
          {scanMode==="manual"&&<div className="tester-ultra-manual-panel">
          <div className="tester-ultra-field"><label htmlFor="ultra-enrollments">ENROLLMENT NUMBERS · ONE PER LINE</label><textarea id="ultra-enrollments" value={enrollmentText} onChange={(event:ChangeEvent<HTMLTextAreaElement>)=>setEnrollmentText(event.target.value)} placeholder={"BE23S01F001\nBE23S01F002\nBT25S01F001"} rows={6}/><div className="tester-ultra-input-footer"><span>{enrollmentList.length} / 100 unique enrollments</span><span>{duplicateCount>0?duplicateCount+" duplicates will be removed automatically":"Duplicates are automatically removed"}</span><button type="button" className="tester-ultra-inline-clear" onClick={()=>{abortRef.current?.abort();setRunning(false);setEnrollmentText("");setGeneratedEnrollments([]);setRows([]);clearAutoScanCheckpoint();setSelectedSessions([]);setSelectedSemesters([]);setFilter("");setRegisteredSubjectKeys([]);setNotice("All enrollment numbers, selections and previous audit results were cleared.");setError("");setGeneratorError("");}}>Clear list ×</button></div><small className="tester-ultra-muted">Paste official IDs here, or generate synthetic sample IDs below for parser and workflow testing. Generated IDs are illustrative only and are not real student records.</small>
            <div className="tester-ultra-generator">
              <div className="tester-ultra-generator-heading"><div><span>SAMPLE DATA BUILDER</span><strong>Generate enrollment list</strong><small>Uses the enrollment identity format: programme + admission year + mode + branch + fixed F + serial</small></div><WandSparkles size={20}/></div>
              <div className="tester-ultra-generator-fields">
                <label>PROGRAMME<select value={sampleProgramme} onChange={event=>{const next=event.target.value as "BE"|"BT"|"MT"|"MC";setSampleProgramme(next);setSampleAdmissionMode("F");setSampleBranch(next==="MT"?"09":next==="MC"?"":"01");}}><option value="BE">BE · New CBCS</option><option value="BT">B.Tech · NEP</option><option value="MT">M.Tech · NEP</option><option value="MC">MCA · NEP</option></select></label>
                <label>ADMISSION YEAR<input type="number" min="2000" max="2099" value={sampleAdmissionYear} onChange={event=>setSampleAdmissionYear(event.target.value)}/></label>
                {sampleProgramme==="MC"||sampleProgramme==="MT"?<label>ADMISSION MODE<input value="Regular (F) · Postgraduate" readOnly/></label>:<label>ADMISSION MODE<select value={sampleAdmissionMode} onChange={event=>setSampleAdmissionMode(event.target.value as "F"|"S")}><option value="F">Regular (F)</option><option value="S">Direct Second Year / DSE (S)</option></select></label>}
                {sampleProgramme==="MC"?<label>MCA BRANCH CODE<input value={sampleBranch} onChange={event=>setSampleBranch(event.target.value.replace(/[^0-9]/g,"").slice(0,2))} inputMode="numeric" maxLength={2} placeholder="2-digit code from enrollment"/><small>Use the exact two-digit code printed in a real MCA enrollment number.</small></label>:sampleProgramme==="MT"?<label>M.TECH SPECIALIZATION<select value={sampleBranch} onChange={event=>setSampleBranch(event.target.value)}><option value="09">Structural Engineering · 09</option><option value="08">Water Resources Engineering · 08</option><option value="16">Geotechnical Engineering · 16</option><option value="15">Electrical Machines and Drives · 15</option><option value="12">Electrical Power Systems · 12</option><option value="13">Electronics & Telecommunication · 13</option><option value="05">Computer Science & Engineering · 05</option></select></label>:<label>BRANCH<select value={sampleBranch} onChange={event=>setSampleBranch(event.target.value)}><option value="01">Civil Engineering · 01</option><option value="02">Mechanical Engineering · 02</option><option value="03">Electrical Engineering · 03</option><option value="04">Electronics & Telecommunication · 04</option><option value="05">Computer Science & Engineering · 05</option><option value="06">Information Technology · 06</option></select></label>}
                <label>STARTING SERIAL<input type="number" min="1" max="999" value={sampleSerialStart} onChange={event=>setSampleSerialStart(event.target.value)}/></label>
                <label>NUMBER TO GENERATE<input type="number" min="1" max="100" value={sampleCount} onChange={event=>setSampleCount(event.target.value)}/></label>
              </div>
              <div className="tester-ultra-generator-actions"><button type="button" onClick={generateSampleEnrollments}><WandSparkles size={14}/> Generate sample list</button><span>Max 100 per batch · serials 001–999</span></div>
              {generatorError&&<p className="tester-ultra-error" role="alert">{generatorError}</p>}
              {generatedEnrollments.length>0&&<div className="tester-ultra-generator-preview"><div><strong>{generatedEnrollments.length} sample IDs ready</strong><button type="button" onClick={importGeneratedEnrollments} >Import into batch <span>→</span></button></div><textarea readOnly rows={Math.min(5,generatedEnrollments.length)} value={generatedEnrollments.join("\n")}/><small>These IDs follow the selected programme, year, admission mode and branch. They are synthetic and may not exist in GECA's official result archive.</small></div>}
            </div><div className="tester-ultra-sort-summary"><span>Auto-sort follows enrollment identity rules</span>{Object.entries(enrollmentSchemeCounts).map(([label,count])=><b key={label}>{label} <i>{count}</i></b>)}</div><button className="tester-ultra-sort-button" type="button" onClick={()=>setEnrollmentText(sortedEnrollmentList.join("\n"))} disabled={!enrollmentList.length}>Sort enrollment list · New CBCS → NEP → Other</button></div>
          </div>}
        </div>
        {scanMode==="manual"&&enrollmentList.length>100&&<p className="tester-ultra-error">This batch contains more than 100 unique enrollment numbers. Split it into smaller batches.</p>}
        <div className="tester-ultra-config-grid">
          <div className="tester-ultra-field"><label>EXAMINATION SESSIONS</label><div className="tester-ultra-session-actions"><button type="button" onClick={()=>setSelectedSessions([])} disabled={!selectedSessions.length}>Clear selection</button><span>{selectedSessions.length} selected · choose sessions individually</span></div><div className="tester-ultra-session-list">{loadingSessions?<span className="tester-ultra-muted">Loading official GECA sessions…</span>:sessions.length?sessions.map(session=><label key={session.id} className="tester-ultra-check"><input type="checkbox" checked={selectedSessions.includes(session.id)} onChange={()=>toggleSession(session.id)}/><span>{session.title}</span></label>):<span className="tester-ultra-muted">No examination sessions loaded.</span>}</div><button className="tester-ultra-text-button" type="button" onClick={()=>{setLoadingSessions(true);fetchJson(API+"/api/tester/results/sessions?refresh=1").then(body=>{const loaded=normalizeResultSessions(body.sessions);setSessions(loaded);}).catch(reason=>setError(reason instanceof Error?reason.message:"Unable to refresh sessions.")).finally(()=>setLoadingSessions(false));}}><RefreshCw size={13}/> Refresh sessions</button></div>
          {scanMode==="manual"&&<div className="tester-ultra-field"><label>SEMESTERS TO AUDIT</label><div className="tester-ultra-semester-grid">{Array.from({length:enrollmentList.length>0&&enrollmentList.every(value=>/^(?:MC|MT)/.test(value))?4:8},(_,index)=>index+1).map(semester=>{const parsed=enrollmentList.map(value=>/^(BE|BT)(\d{2})([FS])(\d{2})F(\d{3})$/.exec(value)).filter(Boolean) as RegExpExecArray[];const onlyDse=parsed.length>0&&parsed.length===enrollmentList.length&&parsed.every(match=>match[3]==="S");const unavailable=onlyDse&&semester<3;return <label key={semester} className={"tester-ultra-semester "+(selectedSemesters.includes(semester)?"selected":"")+(unavailable?" disabled":"")}><input type="checkbox" checked={selectedSemesters.includes(semester)} disabled={unavailable} onChange={()=>toggleSemester(semester)}/><span>SEM {semester}</span></label>;})}</div><small>No semesters are preselected. Semester 1–2 are disabled when every recognized BE/BT enrollment in the pasted list is DSE; mixed or unrecognized lists remain selectable and the audit applies each student’s actual entry semester.</small></div>}
        </div>
        {error&&<p className="tester-ultra-error" role="alert">{error}</p>}
        <div className="tester-ultra-actions">{running?<button className="tester-ultra-stop" type="button" onClick={stopAudit}><Square size={15}/> Stop scan</button>:<button className="tester-ultra-run" type="button" onClick={()=>{setActiveTab("subjects");setNewSubjectsOnly(true);void runAudit();}} disabled={scanMode!=="manual"||!institution||!supportedInstitution||!enrollmentList.length||enrollmentList.length>100||!selectedSessions.length||!selectedSemesters.length||!token}><Search size={16}/> Scan batch for new subjects <span>→</span></button>}<span><ShieldCheck size={14}/> Read-only discovery · New subjects are flagged for review before catalogue registration</span></div>
        </>}
      </section>

      {(rows.length>0)&&<>
        <section className="tester-ultra-results">
          <div className="tester-ultra-section-heading"><div><span>02 · BATCH PERFORMANCE</span><h2>Audit overview</h2></div><div className="tester-ultra-result-actions"><span>{completedCount} / {rows.length} processed</span><button type="button" onClick={exportCsv} disabled={!rows.length}><Download size={15}/> Student CSV</button><button type="button" onClick={exportFindingsCsv} disabled={!globalFindings.length}><Download size={15}/> Findings CSV</button></div></div>
          <div className="tester-ultra-audit-clear-row"><span>Clear the enrollment numbers and reports from this audit batch.</span><button type="button" onClick={()=>{abortRef.current?.abort();setRunning(false);setEnrollmentText("");setGeneratedEnrollments([]);setRows([]);clearAutoScanCheckpoint();setFilter("");setNotice("Audit enrollment numbers and results were cleared.");setError("");setGeneratorError("");}}><span aria-hidden="true">×</span> Clear audit enrollments</button></div>
          <div className="tester-ultra-progress"><i style={{width:(rows.length?completedCount/rows.length*100:0)+"%"}}/></div>
          <div className="tester-ultra-metrics">
            <article><span>ENROLLMENTS</span><strong>{rows.length}</strong><small>In this batch</small></article>
            <article><span>COMPLETED</span><strong className="good">{successfulCount}</strong><small>All selected semesters verified</small></article>
            <article><span>AVERAGE CGPA</span><strong>{averageCgpa===null?"—":averageCgpa.toFixed(2)}</strong><small>{averageCgpa===null?"Select a single scheme and admission cohort":"Verified students in one cohort"}</small></article>
            <article><span>NEW / MISMATCHED</span><strong>{globalFindings.length}</strong><small>Unique subject findings</small></article>
            <article><span>FAILED / PARTIAL</span><strong className="bad">{failedCount} / {rows.filter(row=>row.status==="partial").length}</strong><small>{issueCount} findings and errors</small></article>
          </div>
          <nav className="tester-ultra-tabs"><button className={activeTab==="students"?"active":""} onClick={()=>setActiveTab("students")}><Users size={15}/> Student reports</button><button className={activeTab==="subjects"?"active":""} onClick={()=>setActiveTab("subjects")}><BookOpen size={15}/> Global subject registry <b>{globalFindings.length}</b></button><button className={activeTab==="branches"?"active":""} onClick={()=>setActiveTab("branches")}><BarChart3 size={15}/> Branch analytics</button><button className={activeTab==="issues"?"active":""} onClick={()=>setActiveTab("issues")}><Activity size={15}/> System issues <b>{issueRows.length}</b></button></nav>
          {activeTab==="students"&&<div className="tester-ultra-table-wrap"><div className="tester-ultra-table-toolbar"><strong>Individual enrollment reports</strong><div><Search size={14}/><input value={filter} onChange={event=>setFilter(event.target.value)} placeholder="Search enrollment, branch, scheme or admission type"/></div></div><table className="tester-ultra-table"><thead><tr><th>ENROLLMENT</th><th>BRANCH / SCHEME</th><th>SEMESTER SGPA</th><th>CGPA</th><th>FINDINGS</th><th>STATUS</th><th>REPORT</th></tr></thead><tbody>{visibleRows.map(row=><tr key={row.enrollment}><td><strong>{row.enrollment}</strong><small>{row.admissionMode}</small></td><td>{row.branch||"—"}<small>{row.scheme}</small></td><td><div className="tester-ultra-semester-pills">{row.semesters.map(sem=><span key={sem.semester} className={sem.failedRemark?"failed-remark":sem.incompleteRemark?"incomplete-remark":sem.hasDGrade?"d-grade-remark":""} title={sem.status+(sem.hasDGrade?" · AT LEAST ONE D GRADE":sem.failedRemark?" · FAILED REMARK":sem.incompleteRemark?" · INCOMPLETE RESULT":"")+" · CGPA "+(sem.cgpa===null?"—":sem.cgpa.toFixed(2))}>S{sem.semester}: {sem.sgpa===null?"—":sem.sgpa.toFixed(2)}{sem.hasDGrade?" · D GRADE":sem.failedRemark?" · FAIL":sem.incompleteRemark?" · INCOMPLETE":""}</span>)}</div></td><td><strong>{row.cgpa===null?"—":row.cgpa.toFixed(2)}</strong></td><td><span className="tester-ultra-finding-count">{row.semesters.reduce((total, sem) => total + sem.subjects, 0)} subjects · {row.findings.length} findings · {row.errors.length} errors</span>{row.errors.slice(0,1).map((item,index)=><small key={index} className="tester-ultra-row-error">{item}</small>)}</td><td><span className={"tester-ultra-status "+row.status}>{row.status==="partial"&&row.semesters.some(sem=>sem.incompleteRemark)?"INCOMPLETE":row.status.toUpperCase()}</span></td><td><details className="tester-ultra-row-details tester-ultra-student-report"><summary>View grade report</summary><div className="tester-ultra-student-report-content"><div className="tester-ultra-report-identity"><strong>{row.enrollment}</strong><span>{row.branch||"Branch unavailable"} · {row.scheme||"Scheme unavailable"} · {row.admissionMode||"Admission unavailable"}</span><b>Overall CGPA: {row.cgpa===null?"—":row.cgpa.toFixed(2)}</b>{row.semesters.some(sem=>sem.hasDGrade)&&<span className="tester-ultra-d-grade-label">D GRADE · SUBJECT NEEDS ATTENTION</span>}</div>{row.semesters.map(sem=><section className="tester-ultra-report-semester" key={sem.semester}><header><strong>Semester {sem.semester}</strong><span>SGPA: {sem.sgpa===null?"—":sem.sgpa.toFixed(2)} · CGPA: {sem.cgpa===null?"—":sem.cgpa.toFixed(2)}</span><small>{sem.credits} credits · {sem.status}</small>{sem.incompleteRemark&&<span className="tester-ultra-incomplete-label">INCOMPLETE · SGPA FROM AVAILABLE GRADES</span>}</header>{sem.gradeReport.length>0?<div className="tester-ultra-report-subject-wrap"><table className="tester-ultra-report-subjects"><thead><tr><th>SUBJECT</th><th>COURSE CODE</th><th>CREDITS</th><th>GRADE</th><th>GRADE POINT</th></tr></thead><tbody>{sem.gradeReport.map((subject,index)=><tr key={subject.courseCode+"-"+index}><td>{subject.courseName}</td><td>{subject.courseCode}</td><td>{subject.credits===null?"—":subject.credits}</td><td><strong className={/^D(?:[123])?$/.test(subject.grade)?"tester-ultra-d-grade-value":""}>{subject.grade||"—"}</strong></td><td>{subject.gradePoints===null?"—":subject.gradePoints.toFixed(1)}</td></tr>)}</tbody></table></div>:<p className="tester-ultra-report-empty">No subject-level grades were parsed for this semester.</p>}{sem.error&&<p className="tester-ultra-row-error">{sem.error}</p>}</section>)}{row.findings.length>0&&<section className="tester-ultra-report-findings"><strong>Catalogue findings</strong>{row.findings.map((item,index)=><p key={item.code+item.kind+index}>{item.kind.replace("_"," ")} · {item.name} ({item.code})</p>)}</section>}{row.errors.length>0&&<section className="tester-ultra-report-findings"><strong>Audit diagnostics</strong>{row.errors.map((item,index)=><p className="tester-ultra-row-error" key={index}>{item}</p>)}</section>}</div></details></td></tr>)}</tbody></table>{visibleRows.length===0&&<p className="tester-ultra-empty">No enrollments match this search.</p>}</div>}
          {activeTab==="subjects"&&<div className="tester-ultra-table-wrap"><div className="tester-ultra-table-toolbar"><strong>Newly detected subjects</strong><span>{globalFindings.filter(item=>item.kind==="NEW").length} new · {globalFindings.length} total findings</span><div className="tester-ultra-subject-filter"><button type="button" className={newSubjectsOnly?"active":""} onClick={()=>setNewSubjectsOnly(true)}>New only</button><button type="button" className={!newSubjectsOnly?"active":""} onClick={()=>setNewSubjectsOnly(false)}>All findings</button></div></div><p className="tester-ultra-subject-hint">Scan official result PDFs to discover course codes missing from the catalogue. Review the source details before adding any subject.</p><table className="tester-ultra-table"><thead><tr><th>SUBJECT / CODE</th><th>FINDING</th><th>SEMESTERS</th><th>OCCURRENCES</th><th>BRANCHES</th><th>AFFECTED ENROLLMENTS</th><th>CATALOGUE</th></tr></thead><tbody>{globalFindings.filter(item=>!newSubjectsOnly||item.kind==="NEW").map((item,index)=>{const subjectKey=item.curriculumId+"|"+normalizeCode(item.code);const alreadyAdded=registeredSubjectKeys.includes(subjectKey);return <tr key={item.code+item.kind+item.semesters.join("-")+index}><td><strong>{item.name}</strong><small>{item.code}</small></td><td><span className={"tester-ultra-finding-kind "+item.kind.toLowerCase()}>{item.kind.replace("_"," ")}</span></td><td>{item.semesters.join(", ")}</td><td><strong>{item.occurrences}</strong></td><td>{item.branchNames.join(", ")||"—"}</td><td><small>{item.enrollments.join(", ")}</small></td><td>{item.kind!=="NEW"?"—":alreadyAdded?<span className="tester-ultra-added">Registered ✓</span>:<details className="tester-ultra-add-subject"><summary>Add subject</summary><form onSubmit={event=>void addDiscoveredSubject(event,item)}><label>Credits<input name="credits" type="number" min="0.5" max="30" step="0.5" required/></label><label>Semester<input name="semesterNumber" type="number" min="1" max="12" defaultValue={item.semesters[0]} required/></label><button type="submit">Confirm & add</button></form></details>}</td></tr>;})}</tbody></table>{globalFindings.filter(item=>!newSubjectsOnly||item.kind==="NEW").length===0&&<p className="tester-ultra-empty">{rows.length?"No newly detected subjects in this batch.":"Run a batch scan to identify subjects that are not in the catalogue yet."}</p>}</div>}
          {activeTab==="issues"&&<div className="tester-ultra-table-wrap"><div className="tester-ultra-table-toolbar"><strong>System issue explorer</strong><span>{issueRows.length} diagnostics across {new Set(issueRows.map(item=>item.enrollment)).size} enrollments</span></div><table className="tester-ultra-table"><thead><tr><th>SEVERITY</th><th>ENROLLMENT</th><th>BRANCH</th><th>SEMESTER</th><th>DIAGNOSTIC</th></tr></thead><tbody>{issueRows.map((item,index)=><tr key={item.enrollment+item.semester+index}><td><span className={"tester-ultra-severity "+item.severity.toLowerCase()}>{item.severity}</span></td><td><strong>{item.enrollment}</strong></td><td>{item.branch||"—"}</td><td>{item.semester}</td><td>{item.detail}</td></tr>)}</tbody></table>{!issueRows.length&&<p className="tester-ultra-empty">No system issues were reported for this batch.</p>}</div>}
          {activeTab==="branches"&&<div className="tester-ultra-branch-panel"><div className="tester-ultra-analytics-controls"><label>SCHEME<select value={analyticsScheme} onChange={event=>setAnalyticsScheme(event.target.value)}><option value="ALL">All schemes</option>{schemeOptions.map(value=><option key={value} value={value}>{value}</option>)}</select></label><label>ADMISSION TYPE<select value={analyticsAdmission} onChange={event=>setAnalyticsAdmission(event.target.value)}><option value="ALL">Regular + DSE</option><option value="REGULAR">Regular only</option><option value="DSE">DSE only</option></select></label><label>SEMESTER<select value={analyticsSemester} onChange={event=>setAnalyticsSemester(Number(event.target.value))}>{Array.from({length:8},(_,i)=>i+1).map(value=><option key={value} value={value}>Semester {value}</option>)}</select></label><label>METRIC<select value={analyticsMetric} onChange={event=>setAnalyticsMetric(event.target.value as "sgpa"|"cgpa")}><option value="sgpa">SGPA</option><option value="cgpa">Cumulative CGPA</option></select></label></div><div className="tester-ultra-table-toolbar"><strong>Batch-wide performance · all audited semesters</strong><span>{analyticsMetric.toUpperCase()} · verified results only</span></div><div className="tester-ultra-analytics-summary">{batchScoreStats?<><div><small>OVERALL AVERAGE</small><strong>{batchScoreStats.average.toFixed(2)}</strong></div><div><small>OVERALL MINIMUM</small><strong>{batchScoreStats.min.toFixed(2)}</strong></div><div><small>OVERALL MAXIMUM</small><strong>{batchScoreStats.max.toFixed(2)}</strong></div><div><small>VERIFIED SEMESTER RECORDS</small><strong>{batchScoreStats.count}</strong></div></>:<p className="tester-ultra-empty">No verified {analyticsMetric.toUpperCase()} values in this batch yet.</p>}</div><div className="tester-ultra-table-toolbar"><strong>Selected semester · {analyticsSemester}</strong><span>{analyticsMetric.toUpperCase()} distribution for the current filters</span></div><div className="tester-ultra-analytics-summary">{selectedSemesterStats?<><div><small>AVERAGE</small><strong>{selectedSemesterStats.average.toFixed(2)}</strong></div><div><small>MINIMUM</small><strong>{selectedSemesterStats.min.toFixed(2)}</strong></div><div><small>MAXIMUM</small><strong>{selectedSemesterStats.max.toFixed(2)}</strong></div><div><small>VALID STUDENTS</small><strong>{selectedSemesterStats.count}</strong></div></>:<p className="tester-ultra-empty">No verified {analyticsMetric.toUpperCase()} values for Semester {analyticsSemester} yet.</p>}</div><div className="tester-ultra-table-toolbar"><strong>Inter-branch comparison · {analyticsMetric.toUpperCase()}</strong><span>Branch average, minimum and maximum</span></div>{branchStats.length?branchStats.map(item=><div className="tester-ultra-branch-row" key={item.branch}><div><strong>{item.branch}</strong><small>{item.count} students · min {item.min.toFixed(2)} · max {item.max.toFixed(2)}</small></div><div className="tester-ultra-branch-track"><i style={{width:(item.average*10)+"%"}}/></div><b>{item.average.toFixed(2)}</b></div>):<p className="tester-ultra-empty">Branch analytics will appear as verified semester results arrive.</p>}<div className="tester-ultra-table-toolbar"><strong>All enrollment scorecards · Semester {analyticsSemester}</strong><button type="button" onClick={exportAnalyticsCsv}><Download size={14}/> Export student analytics CSV</button></div><div className="tester-ultra-table-wrap"><table className="tester-ultra-table"><thead><tr><th>ENROLLMENT</th><th>BRANCH / SCHEME</th><th>ADMISSION</th><th>SGPA</th><th>CGPA</th><th>CREDITS</th><th>SUBJECTS</th><th>STATUS / ISSUE</th></tr></thead><tbody>{studentScoreRows.map(item=><tr key={item.enrollment}><td><strong>{item.enrollment}</strong></td><td>{item.branch}<small>{item.scheme}</small></td><td>{item.admissionMode}</td><td>{item.sgpa===null?"—":item.sgpa.toFixed(2)}</td><td>{item.cgpa===null?"—":item.cgpa.toFixed(2)}</td><td>{item.credits}</td><td>{item.subjects}</td><td><span className={"tester-ultra-status "+(item.status==="VERIFIED"?"completed":item.status==="NOT FOUND"?"failed":"partial")}>{item.status}</span>{item.issue&&<small className="tester-ultra-row-error">{item.issue}</small>}</td></tr>)}</tbody></table>{!studentScoreRows.length&&<p className="tester-ultra-empty">No enrollments are available for the selected filters.</p>}</div><div className="tester-ultra-table-toolbar"><strong>Intra-branch student benchmark</strong><span>Score compared with own branch average</span></div><div className="tester-ultra-table-wrap"><table className="tester-ultra-table"><thead><tr><th>ENROLLMENT</th><th>BRANCH</th><th>{analyticsMetric.toUpperCase()}</th><th>BRANCH AVERAGE</th><th>DIFFERENCE</th></tr></thead><tbody>{intraRows.map(item=><tr key={item.enrollment}><td><strong>{item.enrollment}</strong></td><td>{item.branch}</td><td>{item.value.toFixed(2)}</td><td>{item.branchAverage.toFixed(2)}</td><td><strong className={item.delta>=0?"good":"bad"}>{item.delta>=0?"+":""}{item.delta.toFixed(2)}</strong></td></tr>)}</tbody></table>{!intraRows.length&&<p className="tester-ultra-empty">No students have verified scores for this cohort and semester.</p>}</div><p className="tester-ultra-branch-note">Intra-branch analysis compares each student with the average, minimum and maximum for their own branch. Inter-branch analysis compares branch averages for the selected semester and metric. Only verified results are included; missing results are never treated as zero.</p></div>}
          {awaitingNextBranch&&autoRunMode==="individual"&&<div className="tester-ultra-next-branch"><div className="tester-ultra-next-branch-top"><span>BRANCH REPORT COMPLETE</span><b>{activeAutoBranchDone} / 70 processed · {activeAutoBranchFailed} failed</b></div><h3>{activeAutoBranchName} scan is finished</h3><p>Your complete student reports and this branch’s analytics are ready above. The next branch has not been scanned. Continue only when you choose to.</p><div className="tester-ultra-next-branch-actions">{activeAutoBranchFailed>0&&<button type="button" className="tester-ultra-next-branch-retry" onClick={resumeAutoScan} disabled={running||loadingSessions||!sessions.length}>Retry {activeAutoBranchFailed} failed students</button>}<button type="button" onClick={continueNextBranch} disabled={running||!autoScanCheckpoint||autoScanCheckpoint.currentBranchIndex>=autoScanCheckpoint.branches.length-1}>Continue to {AUTO_SCAN_BRANCHES.find(item=>item.code===autoScanCheckpoint?.branches[(autoScanCheckpoint?.currentBranchIndex||0)+1])?.name||"next branch"} <span>→</span></button></div></div>}
        </section>
      </>}
      {notice&&<p className="tester-ultra-notice" role="status">{notice}</p>}
      {createPortal(<div className="tester-ultra-clear-bar" role="region" aria-label="Batch actions"><div className="tester-ultra-clear-summary"><strong>{enrollmentList.length} <span>enrollments</span></strong><i/> <span>{rows.length} audit results</span></div><button type="button" className="tester-ultra-clear-bottom" onClick={()=>{abortRef.current?.abort();setRunning(false);setEnrollmentText("");setGeneratedEnrollments([]);setRows([]);clearAutoScanCheckpoint();setNotice("All enrollment numbers and previous audit results were cleared.");setError("");setGeneratorError("");}}><span aria-hidden="true">×</span> Clear all numbers</button></div>, document.body)}
      <footer className="tester-ultra-footer">Gradly Ultra Testing · Official result PDFs are inspected read-only · Student accounts and production academic records remain untouched.</footer>
    </section>
  </main>;
}
