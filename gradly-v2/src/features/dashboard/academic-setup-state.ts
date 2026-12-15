/** Resolve the expected graduation year from the academic session, or infer it from admission and programme duration. */
export function getExpectedGraduationYear(
  graduationSession: string | null | undefined,
  admissionYear: number | null | undefined,
  totalSemesters: number,
  entrySemester = 1,
): number | null {
  const sessionYear = String(graduationSession || "").match(/(?:19|20)\d{2}/);
  if (sessionYear) return Number(sessionYear[0]);
  const admitted = Number(admissionYear);
  if (!Number.isInteger(admitted) || admitted < 1900 || admitted > 2200 || !Number.isInteger(totalSemesters) || totalSemesters < 1) return null;
  const entry = Number.isInteger(entrySemester) && entrySemester >= 1 && entrySemester <= totalSemesters ? entrySemester : 1;
  return admitted + Math.ceil((totalSemesters - entry + 1) / 2);
}

/** Estimate delay in months; use semester distance when available, otherwise compare graduation year with the current year. */
export function calculateAcademicDelayMonths(
  predictedSemester: number | null,
  selectedSemester: string,
  expectedGraduationYear: number | null,
  currentYear: number,
): number | null {
  if (!selectedSemester || selectedSemester === "COMPLETED") return null;
  const selected = Number(selectedSemester);
  // Once the expected graduation year has passed, the calendar gap is the
  // authoritative delay. A matching auto-selected semester must not hide it.
  if (expectedGraduationYear !== null && Number.isInteger(expectedGraduationYear) && currentYear > expectedGraduationYear) {
    return (currentYear - expectedGraduationYear) * 12;
  }
  if (predictedSemester !== null && Number.isInteger(selected) && selected >= 1) {
    return Math.max(0, (predictedSemester - selected) * 6);
  }
  if (expectedGraduationYear === null || !Number.isInteger(expectedGraduationYear)) return null;
  return Math.max(0, (currentYear - expectedGraduationYear) * 12);
}

/** Full academic-year gaps inferred from the distance below the predicted semester. */
export function calculateAcademicGapYears(predictedSemester: number | null, selectedSemester: string): number {
  if (predictedSemester === null || !selectedSemester || selectedSemester === "COMPLETED") return 0;
  const selected = Number(selectedSemester);
  if (!Number.isInteger(selected) || selected < 1 || selected >= predictedSemester) return 0;
  return Math.floor((predictedSemester - selected) / 2);
}

export type StudentAcademicStatus = "ENROLLED" | "GRADUATED";
export type SemesterPeriod = "ODD" | "EVEN";

/** Returns choices through the predicted semester, including even- and odd-semester backlog options. */
export function availableSemesterOptions(
  totalSemesters: number,
  entrySemester = 1,
  predictedSemester: number | null = null,
  _semesterPeriod?: SemesterPeriod,
  expectedDurationEnded = false,
): number[] {
  if (!Number.isInteger(totalSemesters) || totalSemesters < 1) return [];
  const first = Number.isInteger(entrySemester) && entrySemester >= 1 && entrySemester <= totalSemesters ? entrySemester : 1;
  if (!_semesterPeriod) return Array.from({ length: totalSemesters - first + 1 }, (_, index) => first + index);
  const max = predictedSemester !== null && Number.isInteger(predictedSemester)
    ? Math.min(predictedSemester, totalSemesters)
    : expectedDurationEnded
      ? totalSemesters
      : 0;
  if (max < first) return [];
  // Backlog students may be active in either semester parity. The prediction is an upper bound,
  // not a filter that removes even semesters during an odd term (or vice versa).
  return Array.from({ length: max - first + 1 }, (_, index) => first + index);
}

/** Keep a manual choice only while it remains valid for the selected programme and current term. */
export function resolveCurrentSemesterSelection(
  expectedSemester: number | null,
  totalSemesters: number,
  hasManuallySelected: boolean,
  currentSelection: string,
  entrySemester = 1,
  semesterPeriod?: SemesterPeriod,
  expectedDurationEnded = false,
): string {
  const options = availableSemesterOptions(totalSemesters, entrySemester, expectedSemester, semesterPeriod, expectedDurationEnded);
  if (hasManuallySelected && currentSelection === "COMPLETED") return currentSelection;
  const current = Number(currentSelection);
  if (hasManuallySelected && Number.isInteger(current) && options.includes(current)) return currentSelection;
  return expectedSemester !== null && options.includes(expectedSemester) ? String(expectedSemester) : "";
}

export function academicStatusForSemester(selection: string): StudentAcademicStatus {
  return selection === "COMPLETED" ? "GRADUATED" : "ENROLLED";
}
