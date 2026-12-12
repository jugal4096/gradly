import assert from "node:assert/strict";
import test from "node:test";
import {
  academicSectionsForEnrollment,
  aggregateFirstYearSemesterTwoResultDocuments,
  isFirstYearAprilMay2026Target,
  isVerifiedFirstYearSemesterTwoSubjectPdf,
  selectGecaAcademicDocuments,
  selectGecaBranchDocuments,
  selectGecaSemesterDocuments,
  inferGecaSemesterFromCourseCodes,
  subjectPrefixesForEnrollment,
  extractSubjectResultGrades,
  extractMatchingGrades,
  extractESE2024VerticalGrades,
  isRestrictedGecaResultFetch,
  isUsableCourseTitle,
  extractGoogleCourseTitleCandidates,
  type GecaAcademicSection,
} from "./tester-result-sync.service";


test("fragmented aggregation is restricted to GECA First Year Semester II ESE April-May 2026", () => {
  const session = { id: "3018", title: "ESE APRIL-MAY 2026" };
  assert.equal(isFirstYearAprilMay2026Target(session, "BT25F06F001", 2), true);
  assert.equal(isFirstYearAprilMay2026Target(session, "BT25F06F001", 1), false);
  assert.equal(isFirstYearAprilMay2026Target(session, "BT24S06F001", 2), false);
  assert.equal(isFirstYearAprilMay2026Target({ id: "3017", title: "ESE APRIL-MAY 2026" }, "BT25F06F001", 2), false);
  assert.equal(isFirstYearAprilMay2026Target(session, "BT25F06F001", 2, "ITPCC1001"), false);
});


test("unlabelled individual PDFs are semester-validated only for the official first-year Semester II publication", () => {
  const grades = [{ courseCode: "MABSC1003", grade: "A" }];
  assert.equal(isVerifiedFirstYearSemesterTwoSubjectPdf(true, "MABSC1003_RESULT", grades), true);
  assert.equal(isVerifiedFirstYearSemesterTwoSubjectPdf(true, "CEESC1003_RESULT", [
    { courseCode: "CEESC1003", grade: "A" },
    { courseCode: "ITPCC2001", grade: "B+" },
  ]), false);
  assert.equal(isVerifiedFirstYearSemesterTwoSubjectPdf(false, "MABSC1003_RESULT", grades), false);
  assert.equal(isVerifiedFirstYearSemesterTwoSubjectPdf(true, "CIVIL ENGINEERING II SEM REGULAR", grades), false);
  assert.equal(isVerifiedFirstYearSemesterTwoSubjectPdf(true, "MABSC1003_RESULT", []), false);
});

test("first-year common-subject PDFs accept explicit ALL BRANCHES rows", () => {
  const lines = [
    { text: "REGNO CCODE COURSENAME BRANCH GRADE", items: [
      { text: "REGNO", x: 10, y: 700 },
      { text: "CCODE", x: 100, y: 700 },
      { text: "COURSENAME", x: 200, y: 700 },
      { text: "BRANCH", x: 400, y: 700 },
      { text: "GRADE", x: 500, y: 700 },
    ] },
    { text: "BT25F06F007 MABSC1003 Engineering Mathematics ALL BRANCHES A", items: [
      { text: "BT25F06F007", x: 10, y: 680 },
      { text: "MABSC1003", x: 100, y: 680 },
      { text: "Engineering Mathematics", x: 200, y: 680 },
      { text: "ALL BRANCHES", x: 400, y: 680 },
      { text: "A", x: 500, y: 680 },
    ] },
  ];
  assert.deepEqual(
    extractSubjectResultGrades(lines, "BT25F06F007", ["information technology", "information tech"]),
    { enrollmentFound: true, grades: [{ courseCode: "MABSC1003", grade: "A" }] },
  );
});

test("fragmented first-year PDFs merge unique subjects and flag conflicting grades", () => {
  const merged = aggregateFirstYearSemesterTwoResultDocuments([
    { title: "ITPCC1001_RESULT.pdf", url: "https://geca.ac.in/ITPCC1001_RESULT.pdf", programme: null, scheme: "NEP", semester: 2, grades: [
      { courseCode: "ITPCC1001", grade: "A+", courseName: "Computer Organization" },
      { courseCode: "MABSC1003", grade: "B" },
    ] },
    { title: "INFORMATION TECHNOLOGY REGULAR.pdf", url: "https://geca.ac.in/it-regular.pdf", programme: null, scheme: "NEP", semester: 2, grades: [
      { courseCode: "ITPCC1001", grade: "A+" },
      { courseCode: "PHBSC1002", grade: "A" },
      { courseCode: "MABSC1003", grade: "C+" },
    ] },
  ]);
  assert.ok(merged);
  assert.equal(merged.semester, 2);
  assert.equal(merged.sourceDocuments?.length, 2);
  assert.deepEqual(merged.grades.map(row => row.courseCode), ["ITPCC1001", "PHBSC1002"]);
  assert.deepEqual(merged.conflicts, [{
    courseCode: "MABSC1003",
    grades: ["B", "C+"],
    documents: ["ITPCC1001_RESULT.pdf", "INFORMATION TECHNOLOGY REGULAR.pdf"],
  }]);
});

test("ESE Nov-Dec 2024 consolidated rows map ordered grades to the nearest course headers", () => {
  const lines = [
    { text: "MEPCC2001 MEPCC2002 MEPCC2003", items: [
      { text: "MEPCC2001", x: 200, y: 700 },
      { text: "MEPCC2002", x: 300, y: 700 },
      { text: "MEPCC2003", x: 400, y: 700 },
    ] },
    { text: "59 BT24S02F005 A B+ A++", items: [
      { text: "59", x: 20, y: 680 },
      { text: "BT24S02F005", x: 100, y: 680 },
      { text: "A", x: 200, y: 680 },
      { text: "B+", x: 300, y: 680 },
      { text: "A++", x: 400, y: 680 },
    ] },
  ];
  assert.deepEqual(
    extractESE2024VerticalGrades(lines, "BT24S02F005"),
    {
      enrollmentFound: true,
      grades: [
        { courseCode: "MEPCC2001", grade: "A" },
        { courseCode: "MEPCC2002", grade: "B+" },
        { courseCode: "MEPCC2003", grade: "A++" },
      ],
    },
  );
});

test("all published GECA sessions and semesters remain eligible for online retrieval", () => {
  assert.equal(isRestrictedGecaResultFetch({ id: "3018" }, 2), false);
  assert.equal(isRestrictedGecaResultFetch({ id: "3018" }, 1), false);
  assert.equal(isRestrictedGecaResultFetch({ id: "3018" }, 3), false);
  assert.equal(isRestrictedGecaResultFetch({ id: "3017" }, 2), false);
  assert.equal(isRestrictedGecaResultFetch({ id: "9999" }, 2), false);
});

test("regular BT25 Semester II resolves to the first-year GECA section", () => {
  assert.deepEqual(
    academicSectionsForEnrollment("BT25F05F033", "ESE APRIL-MAY 2026", 2),
    ["FIRST_YEAR"],
  );
});

test("direct-second-year BT25 Semester III resolves to the second-year GECA section", () => {
  assert.deepEqual(
    academicSectionsForEnrollment("BT25S05F033", "ESE APRIL-MAY 2026", 3),
    ["SECOND_YEAR"],
  );
});

test("unlabelled subject PDFs remain candidates when academic-section headings mismatch", () => {
  const documents: Array<{ title: string; academicSection: GecaAcademicSection | null }> = [
    { title: "CSE first-year PDF", academicSection: "SECOND_YEAR" },
    { title: "CSE individual subject PDF", academicSection: null },
  ];
  const selection = selectGecaAcademicDocuments(documents, ["FIRST_YEAR"], true);
  assert.equal(selection.fallbackUsed, false);
  assert.deepEqual(selection.documents, [documents[1]]);
});

test("matching academic-section headings retain the targeted first-year scan", () => {
  const documents: Array<{ title: string; academicSection: GecaAcademicSection | null }> = [
    { title: "First-year CSE PDF", academicSection: "FIRST_YEAR" },
    { title: "Second-year CSE PDF", academicSection: "SECOND_YEAR" },
  ];
  const selection = selectGecaAcademicDocuments(documents, ["FIRST_YEAR"], true);
  assert.equal(selection.fallbackUsed, false);
  assert.deepEqual(selection.documents, [documents[0]]);
});

test("semester filtering uses the enclosing GECA section for subject PDFs without semester in filename", () => {
  const documents = [
    { title: "CEESC1003_RESULT", url: "https://geca.ac.in/sem2.pdf", sectionSemester: 2 },
    { title: "CIVIL ENGINEERING II SEM REGULAR", url: "https://geca.ac.in/sem2-regular.pdf", sectionSemester: null },
    { title: "CIVIL ENGINEERING IV SEM REGULAR", url: "https://geca.ac.in/sem4-regular.pdf", sectionSemester: null },
    { title: "CEESC1005_RESULT", url: "https://geca.ac.in/unknown.pdf", sectionSemester: null },
  ];
  assert.deepEqual(
    selectGecaSemesterDocuments(documents, 2),
    // The unknown consolidated PDF is kept for in-PDF semester validation.
    [documents[0], documents[1], documents[3]],
  );
});

test("semester filtering recognizes GECA's abbreviated IV REG and IV BACK labels", () => {
  const documents = [
    { title: "INFORMATION TECHNOLOGY-2021-22 ( CBCS-NEW ) IV REG", url: "https://geca.ac.in/it-iv-reg.pdf", sectionSemester: null },
    { title: "INFORMATION TECHNOLOGY-2021-22 ( CBCS-NEW ) IV BACK", url: "https://geca.ac.in/it-iv-back.pdf", sectionSemester: null },
    { title: "INFORMATION TECHNOLOGY-2021-22 ( CBCS-NEW ) VI REG", url: "https://geca.ac.in/it-vi-reg.pdf", sectionSemester: null },
  ];
  assert.deepEqual(
    selectGecaSemesterDocuments(documents, 4),
    [documents[0], documents[1]],
  );
});

test("semester filtering recognizes GECA filenames ending in IV REGULAR", () => {
  const documents = [
    { title: "CIVIL ENGINEERING IV REGULAR", url: "https://geca.ac.in/iv-regular.pdf", sectionSemester: null },
    { title: "CIVIL ENGINEERING V REGULAR", url: "https://geca.ac.in/v-regular.pdf", sectionSemester: null },
  ];
  assert.deepEqual(selectGecaSemesterDocuments(documents, 5), [documents[1]]);
});

test("semester filtering excludes a PDF when its filename and section identify another semester", () => {
  const documents = [
    { title: "Civil Engineering II SEM REGULAR", url: "https://geca.ac.in/sem2.pdf", sectionSemester: 4 },
    { title: "Civil Engineering IV SEM REGULAR", url: "https://geca.ac.in/sem4.pdf", sectionSemester: 2 },
    { title: "CEESC1005_RESULT", url: "https://geca.ac.in/unknown.pdf", sectionSemester: null },
  ];
  assert.deepEqual(selectGecaSemesterDocuments(documents, 4), [documents[1], documents[2]]);
});


test("semester filtering recognizes Arabic and ordinal semester labels", () => {
  const documents = [
    { title: "CIVIL ENGINEERING SEMESTER 2 REGULAR", url: "https://geca.ac.in/sem2.pdf", sectionSemester: null },
    { title: "CIVIL ENGINEERING 2ND SEMESTER", url: "https://geca.ac.in/2nd-sem.pdf", sectionSemester: null },
    { title: "CIVIL ENGINEERING SEMESTER 4", url: "https://geca.ac.in/sem4.pdf", sectionSemester: null },
  ];
  assert.deepEqual(
    selectGecaSemesterDocuments(documents, 2),
    [documents[0], documents[1]],
  );
});

test("academic section prioritization retains unlabelled links for semester validation", () => {
  const documents: Array<{ title: string; academicSection: GecaAcademicSection | null }> = [
    { title: "First-year result PDF", academicSection: "FIRST_YEAR" },
    { title: "Subject result PDF", academicSection: null },
    { title: "Third-year result PDF", academicSection: "THIRD_YEAR" },
  ];
  const selection = selectGecaAcademicDocuments(documents, ["FIRST_YEAR"], true);
  assert.deepEqual(selection.documents, [documents[0], documents[1]]);
});

test("unlabelled consolidated NEP backlog PDFs remain candidates despite stale page semester headings", () => {
  const documents = [
    { title: "COMPUTER SCIENCE AND ENGINEERING-2023-24 (NEP) BACK", url: "https://geca.ac.in/cse-back.pdf", sectionSemester: 3 },
  ];
  assert.deepEqual(selectGecaSemesterDocuments(documents, 4), documents);
});

test("semester inference uses only branch-specific core course-code ranges and rejects mixed sets", () => {
  assert.equal(inferGecaSemesterFromCourseCodes("05", [
    { courseCode: "CSPCC2006", grade: "A" },
    { courseCode: "CSPCC2009", grade: "B+" },
  ]), 4);
  assert.equal(inferGecaSemesterFromCourseCodes("05", [
    { courseCode: "CSPCC3005", grade: "A" },
    { courseCode: "CSPCC3008", grade: "B" },
  ]), 6);
  assert.equal(inferGecaSemesterFromCourseCodes("05", [
    { courseCode: "CSPCC2001", grade: "A" },
    { courseCode: "CSPCC2006", grade: "B" },
  ]), null);
  assert.equal(inferGecaSemesterFromCourseCodes("06", [
    { courseCode: "ITPCC3010", grade: "A" },
    { courseCode: "ITPCC3013", grade: "B+" },
  ]), 6);
});

test("semester filtering leaves all documents untouched when no semester is selected", () => {
  const documents = [
    { title: "CEESC1003_RESULT", url: "https://geca.ac.in/subject.pdf", sectionSemester: 2 },
  ];
  assert.deepEqual(selectGecaSemesterDocuments(documents), documents);
});


test("branch filtering never falls back to unrelated PDFs when no branch label matches", () => {
  const documents = [
    { title: "CIVIL ENGINEERING V REGULAR", url: "https://geca.ac.in/civil-v.pdf" },
    { title: "Mechanical Engineering V REGULAR", url: "https://geca.ac.in/mech-v.pdf" },
    { title: "List of PhD Students", url: "https://geca.ac.in/phd.pdf" },
  ];
  assert.deepEqual(
    selectGecaBranchDocuments(documents, ["civil"], ["CEESC", "CEOE"]),
    [documents[0]],
  );
  assert.deepEqual(
    selectGecaBranchDocuments(documents.slice(1), ["civil"], ["CEESC", "CEOE"]),
    [],
  );
});

test("Ultra branch subject-code families include newly introduced GECA electives", () => {
  assert.deepEqual(subjectPrefixesForEnrollment("BT", "01"), ["CE", "IN"]);
  assert.deepEqual(subjectPrefixesForEnrollment("BT", "06"), ["IT", "IN"]);
});

test("branch filtering admits newer GECA subject code families for the selected branch", () => {
  const civil = [
    { title: "CEIKS1001_RESULT", url: "https://geca.ac.in/CEIKS1001_RESULT.pdf" },
    { title: "ITELC3003_RESULT", url: "https://geca.ac.in/ITELC3003_RESULT.pdf" },
  ];
  assert.deepEqual(selectGecaBranchDocuments(civil, ["civil"], ["CE", "IN"]), [civil[0]]);
  assert.deepEqual(selectGecaBranchDocuments(civil, ["information technology"], ["IT", "IN"]), [civil[1]]);
});

test("consolidated parser retains newly introduced CEIKS and ITELC subject columns", () => {
  const enrollment = "BT25F06F004";
  const codes = ["ITELC3003", "INMDM2005"];
  const lines = [
    { text: codes.join(" "), items: codes.map((code, index) => ({ text: code, x: 200 + index * 120, y: 700 })) },
    { text: enrollment + " A B+", items: [
      { text: enrollment, x: 70, y: 680 },
      { text: "A", x: 200, y: 680 },
      { text: "B+", x: 320, y: 680 },
    ] },
  ];
  assert.deepEqual(extractMatchingGrades(lines, enrollment), {
    enrollmentFound: true,
    grades: [
      { courseCode: "ITELC3003", grade: "A" },
      { courseCode: "INMDM2005", grade: "B+" },
    ],
  });
});

test("branch filtering accepts only known subject-code prefixes for the selected branch", () => {
  const documents = [
    { title: "CEESC1005_RESULT", url: "https://geca.ac.in/subject.pdf" },
    { title: "CSESC1005_RESULT", url: "https://geca.ac.in/cse.pdf" },
  ];
  assert.deepEqual(
    selectGecaBranchDocuments(documents, ["civil"], ["CEESC", "CEOE"]),
    [documents[0]],
  );
});

test("branch filtering admits generic subject result PDFs for in-PDF validation", () => {
  const documents = [
    { title: "AMESC1001_RESULT", url: "https://geca.ac.in/AMESC1001_RESULT.pdf" },
    { title: "MABSC1003_RESULT", url: "https://geca.ac.in/MABSC1003_RESULT.pdf" },
    { title: "List of PhD Students", url: "https://geca.ac.in/phd.pdf" },
  ];
  assert.deepEqual(
    selectGecaBranchDocuments(documents, ["mechanical"], ["MEESC", "MEPCC", "MEIKS"]),
    documents.slice(0, 2),
  );
});

test("consolidated NEP parser extracts the official GECA IV result row for BT24F01F001", () => {
  // Course-code/title cells in GECA's ESE APRIL-MAY 2026 Civil NEP IV PDF
  // may be emitted as one PDF.js text item with embedded line breaks.
  const enrollment = "BT24F01F001";
  const codes = [
    "AMPCC2003", "AMPCC2004", "CEEEM1020", "CEPCC2005",
    "CEPCC2006", "CEPCC2007", "CEPCC2008", "CEVSE2001",
    "ETOEC1020", "INAEC1002", "INMDM2002", "INVEC1001",
  ];
  const grades = ["A+", "A", "A+", "A", "A", "B", "A++", "A+", "C+", "A", "A+", "A+"];
  const header = codes.map((code, index) => ({
    text: code + "\nSubject title " + (index + 1),
    x: 200 + index * 70,
    y: 500,
  }));
  const gradeItems = [
    { text: "4", x: 20, y: 480 },
    { text: enrollment, x: 70, y: 480 },
    ...grades.map((grade, index) => ({ text: grade, x: 200 + index * 70, y: 480 })),
  ];
  const parsed = extractMatchingGrades([
    { text: header.map(item => item.text).join(" "), items: header },
    { text: "4 " + enrollment + " " + grades.join(" "), items: gradeItems },
  ], enrollment);
  assert.equal(parsed.enrollmentFound, true);
  assert.deepEqual(parsed.grades, codes.map((courseCode, index) => ({
    courseCode,
    grade: grades[index],
  })));
});

test("consolidated NEP parser keeps subject headers when they are more than 80 text lines above a student", () => {
  const enrollment = "BT24F02F001";
  const codes = ["MEPCC2001", "MEPCC2002", "MEPCC2003"];
  const grades = ["D", "A+", "C"];
  const header = {
    text: codes.join(" "),
    items: codes.map((code, index) => ({ text: code, x: 200 + index * 120, y: 700 })),
  };
  const spacerLines = Array.from({ length: 110 }, (_, index) => ({
    text: "Continuation of result table " + index,
    items: [{ text: "Continuation of result table " + index, x: 20, y: 690 - index * 1.5 }],
  }));
  const studentRow = {
    text: "4 " + enrollment + " " + grades.join(" "),
    items: [
      { text: "4", x: 20, y: 520 },
      { text: enrollment, x: 70, y: 520 },
      ...grades.map((grade, index) => ({ text: grade, x: 200 + index * 120, y: 520 })),
    ],
  };
  const parsed = extractMatchingGrades([header, ...spacerLines, studentRow], enrollment);
  assert.equal(parsed.enrollmentFound, true);
  assert.deepEqual(parsed.grades, codes.map((courseCode, index) => ({
    courseCode,
    grade: grades[index],
  })));
});

test("individual subject parser imports only the target enrollment row with the expected branch", () => {
  const lines = [
    { text: "REGNO STUDNAME CCODE COURSENAME BRANCH Grade", items: [
      { text: "REGNO", x: 20, y: 500 }, { text: "STUDNAME", x: 100, y: 500 },
      { text: "CCODE", x: 400, y: 500 }, { text: "COURSENAME", x: 340, y: 500 },
      { text: "BRANCH", x: 520, y: 500 }, { text: "Grade", x: 700, y: 500 },
    ] },
    { text: "BT25F02F001 Student AMESC1001 Engineering Mechanics Mechanical Engineering A+", items: [
      { text: "BT25F02F001", x: 20, y: 480 }, { text: "Student", x: 100, y: 480 },
      { text: "AMESC1001", x: 400, y: 480 }, { text: "Engineering Mechanics", x: 340, y: 480 },
      { text: "Mechanical Engineering", x: 520, y: 480 }, { text: "A+", x: 700, y: 480 },
    ] },
    { text: "BT25F03F002 Student AMESC1001 Engineering Mechanics Electrical Engineering B", items: [
      { text: "BT25F03F002", x: 20, y: 460 }, { text: "Student", x: 100, y: 460 },
      { text: "AMESC1001", x: 260, y: 460 }, { text: "Engineering Mechanics", x: 340, y: 460 },
      { text: "Electrical Engineering", x: 520, y: 460 }, { text: "B", x: 700, y: 460 },
    ] },
  ];
  const parsed = extractSubjectResultGrades(lines, "BT25F02F001", ["mechanical"]);
  assert.equal(parsed.enrollmentFound, true);
  assert.deepEqual(parsed.grades, [{ courseCode: "AMESC1001", grade: "A+", courseName: "Engineering Mechanics" }]);
});

test("individual subject parser handles GECA tables with optional SEM and shifted row columns", () => {
  const enrollment = "BT25F01F004";
  const civil = ["civil engineering"];
  const layouts = [
    {
      // CEPCC-style: SEM is present; row branch starts left of BRANCH header.
      header: [
        { text: "REGNO", x: 130, y: 749 }, { text: "STUDNAME", x: 189, y: 749 },
        { text: "SEM", x: 387, y: 749 }, { text: "COURSENAME", x: 460, y: 749 },
        { text: "CCODE", x: 574, y: 749 }, { text: "BRANCH", x: 657, y: 749 },
        { text: "Grade", x: 744, y: 749 },
      ],
      row: [
        { text: enrollment, x: 116, y: 652 }, { text: "Student Name", x: 189, y: 652 },
        { text: "2", x: 394, y: 652 }, { text: "Engineering Geology", x: 438, y: 652 },
        { text: "CEPCC1001", x: 564, y: 652 }, { text: "Civil Engineering", x: 632, y: 652 },
        { text: "A", x: 754, y: 652 },
      ],
      expected: [{ courseCode: "CEPCC1001", grade: "A", courseName: "Engineering Geology" }],
    },
    {
      // CHBSC-style: no SEM column; title begins at the COURSENAME header.
      header: [
        { text: "REGNO", x: 327, y: 814 }, { text: "STUDNAME", x: 372, y: 814 },
        { text: "COURSENAME", x: 516, y: 814 }, { text: "CCODE", x: 695, y: 814 },
        { text: "BRANCH", x: 735, y: 814 }, { text: "Grade", x: 868, y: 814 },
      ],
      row: [
        { text: enrollment, x: 327, y: 771 }, { text: "Student Name", x: 372, y: 771 },
        { text: "Battery Science, Lubricant and Green Chemistry", x: 516, y: 771 },
        { text: "CHBSC1002", x: 695, y: 771 }, { text: "Civil Engineering", x: 735, y: 771 },
        { text: "A+", x: 873, y: 771 },
      ],
      expected: [{ courseCode: "CHBSC1002", grade: "A+", courseName: "Battery Science, Lubricant and Green Chemistry" }],
    },
  ];

  for (const layout of layouts) {
    const parsed = extractSubjectResultGrades([
      { text: layout.header.map(item => item.text).join(" "), items: layout.header },
      { text: layout.row.map(item => item.text).join(" "), items: layout.row },
    ], enrollment, civil);
    assert.equal(parsed.enrollmentFound, true);
    assert.deepEqual(parsed.grades, layout.expected);
  }
});

test("individual subject parser supports split headers and a separate grade baseline", () => {
  const enrollment = "BT24F01F001";
  const lines = [
    { text: "REGNO STUDNAME COURSENAME", items: [
      { text: "REGNO", x: 20, y: 810 }, { text: "STUDNAME", x: 100, y: 810 },
      { text: "COURSENAME", x: 300, y: 810 },
    ] },
    { text: "CCODE BRANCH Grade", items: [
      { text: "CCODE", x: 450, y: 800 }, { text: "BRANCH", x: 540, y: 800 },
      { text: "Grade", x: 700, y: 800 },
    ] },
    { text: "BT24F01F001 Student Engineering Mathematics INMDM1002 Civil Engineering", items: [
      { text: enrollment, x: 20, y: 700 }, { text: "Student", x: 100, y: 700 },
      { text: "Engineering Mathematics", x: 300, y: 700 }, { text: "INMDM1002", x: 450, y: 700 },
      { text: "Civil Engineering", x: 540, y: 700 },
    ] },
    { text: "A+", items: [{ text: "A+", x: 700, y: 695 }] },
  ];
  const parsed = extractSubjectResultGrades(lines, enrollment, ["civil"]);
  assert.equal(parsed.enrollmentFound, true);
  assert.deepEqual(parsed.grades, [{ courseCode: "INMDM1002", grade: "A+", courseName: "Engineering Mathematics" }]);
});

test("individual subject parser refuses a target enrollment when its branch column conflicts", () => {
  const lines = [
    { text: "REGNO CCODE BRANCH Grade", items: [
      { text: "REGNO", x: 20, y: 500 }, { text: "CCODE", x: 400, y: 500 },
      { text: "COURSENAME", x: 340, y: 500 }, { text: "BRANCH", x: 520, y: 500 }, { text: "Grade", x: 700, y: 500 },
    ] },
    { text: "BT25F02F001 AMESC1001 Electrical Engineering A+", items: [
      { text: "BT25F02F001", x: 20, y: 480 }, { text: "AMESC1001", x: 400, y: 480 },
      { text: "Electrical Engineering", x: 520, y: 480 }, { text: "A+", x: 700, y: 480 },
    ] },
  ];
  const parsed = extractSubjectResultGrades(lines, "BT25F02F001", ["mechanical"]);
  assert.equal(parsed.enrollmentFound, true);
  assert.deepEqual(parsed.grades, []);
});


test("course-title validation rejects college identity, addresses and result metadata noise", () => {
  assert.equal(isUsableCourseTitle("Engineering Mathematics"), true);
  assert.equal(isUsableCourseTitle("Battery Science, Lubricant and Green Chemistry"), true);
  assert.equal(isUsableCourseTitle("Government College of Engineering"), false);
  assert.equal(isUsableCourseTitle("Chhatrapati Sambhajinagar Maharashtra"), false);
  assert.equal(isUsableCourseTitle("Information Technology Department"), false);
  assert.equal(isUsableCourseTitle("ESE APRIL-MAY 2026"), false);
  assert.equal(isUsableCourseTitle("Enrollment BT24F01F001"), false);
  assert.equal(isUsableCourseTitle("Subject title 1"), false);
});

test("consolidated result parser extracts a title embedded in the course-code header cell", () => {
  const enrollment = "BT24F01F001";
  const lines = [
    { text: "ITPCC3010\\nCryptography and Network Security", items: [
      { text: "ITPCC3010\\nCryptography and Network Security", x: 200, y: 700 },
    ] },
    { text: "4 " + enrollment + " A", items: [
      { text: "4", x: 20, y: 680 },
      { text: enrollment, x: 70, y: 680 },
      { text: "A", x: 200, y: 680 },
    ] },
  ];
  assert.deepEqual(extractMatchingGrades(lines, enrollment), {
    enrollmentFound: true,
    grades: [{ courseCode: "ITPCC3010", grade: "A", courseName: "Cryptography and Network Security" }],
  });
});


test("consolidated GECA parser joins separate and wrapped course-title header rows by column", () => {
  const enrollment = "BT24F01F001";
  const lines = [
    { text: "CEESC1001 CEESC1002", items: [
      { text: "CEESC1001", x: 200, y: 700 },
      { text: "CEESC1002", x: 320, y: 700 },
    ] },
    { text: "Introduction to Data", items: [
      { text: "Introduction to", x: 200, y: 690 },
      { text: "Data", x: 320, y: 690 },
    ] },
    { text: "Engineering Structures", items: [
      { text: "Engineering", x: 200, y: 680 },
      { text: "Structures", x: 320, y: 680 },
    ] },
    { text: "1 BT24F01F001 A B+", items: [
      { text: "1", x: 20, y: 650 },
      { text: enrollment, x: 80, y: 650 },
      { text: "A", x: 200, y: 650 },
      { text: "B+", x: 320, y: 650 },
    ] },
  ];
  const parsed = extractMatchingGrades(lines, enrollment);
  assert.deepEqual(parsed.grades, [
    { courseCode: "CEESC1001", grade: "A", courseName: "Introduction to Engineering" },
    { courseCode: "CEESC1002", grade: "B+", courseName: "Data Structures" },
  ]);
});

test("Google course-title fallback parser accepts an exact-code official GECA result", () => {
  const html = '<div class="MjjYud"><a href="https://geca.ac.in/pdf/syllabus.pdf"><h3>CEIKS1001 - Indian Knowledge Systems</h3></a><div class="VwiC3b">CEIKS1001 Indian Knowledge Systems course details</div></div>';
  assert.deepEqual(extractGoogleCourseTitleCandidates(html, "CEIKS1001"), [
    { title: "Indian Knowledge Systems", url: "https://geca.ac.in/pdf/syllabus.pdf", official: true },
  ]);
});

test("Google course-title fallback rejects unrelated or noisy search results", () => {
  const unrelated = '<div class="MjjYud"><a href="https://example.com/course"><h3>College information and contact details</h3></a><div>General information only</div></div>';
  const noisy = '<div class="MjjYud"><a href="https://geca.ac.in/result.pdf"><h3>CEIKS1001 - Course Details</h3></a><div>CEIKS1001</div></div>';
  assert.deepEqual(extractGoogleCourseTitleCandidates(unrelated, "CEIKS1001"), []);
  assert.deepEqual(extractGoogleCourseTitleCandidates(noisy, "CEIKS1001"), []);
});


test("GECA semester detection recognizes roman labels in consolidated Civil NEP filenames", () => {
  const documents = [
    { title: "CIVIL ENGINEERING-2023-24 ( NEP ) III REGULAR", url: "https://geca.ac.in/civil-iii.pdf", sectionSemester: null },
    { title: "CIVIL ENGINEERING-2023-24 ( NEP ) I SEM", url: "https://geca.ac.in/civil-i.pdf", sectionSemester: null },
  ];
  assert.deepEqual(selectGecaSemesterDocuments(documents, 1), [documents[1]]);
  assert.deepEqual(selectGecaSemesterDocuments(documents, 3), [documents[0]]);
});

test("GECA semester detection recognizes semester labels in both word orders", () => {
  const documents = [
    { title: "CIVIL ENGINEERING 2ND SEMESTER", url: "https://geca.ac.in/2nd.pdf", sectionSemester: null },
    { title: "CIVIL ENGINEERING SEMESTER IV", url: "https://geca.ac.in/iv.pdf", sectionSemester: null },
    { title: "CIVIL ENGINEERING V REGULAR", url: "https://geca.ac.in/v.pdf", sectionSemester: null },
  ];
  assert.deepEqual(selectGecaSemesterDocuments(documents, 2), [documents[0]]);
  assert.deepEqual(selectGecaSemesterDocuments(documents, 4), [documents[1]]);
  assert.deepEqual(selectGecaSemesterDocuments(documents, 5), [documents[2]]);
});


test("consolidated GECA parser extracts a course title placed before its code in the official PDF cell", () => {
  const enrollment = "BT25F01F004";
  const lines = [
    { text: "Indian Knowledge Systems\nCEIKS1001", items: [
      { text: "Indian Knowledge Systems\nCEIKS1001", x: 200, y: 700 },
    ] },
    { text: "1 " + enrollment + " B+", items: [
      { text: "1", x: 20, y: 680 },
      { text: enrollment, x: 70, y: 680 },
      { text: "B+", x: 200, y: 680 },
    ] },
  ];
  assert.deepEqual(extractMatchingGrades(lines, enrollment), {
    enrollmentFound: true,
    grades: [{ courseCode: "CEIKS1001", grade: "B+", courseName: "Indian Knowledge Systems" }],
  });
});

test("consolidated GECA parser can attach a verified title beyond the legacy 48-point header window", () => {
  const enrollment = "BT25F01F004";
  const lines = [
    { text: "CEIKS1001", items: [{ text: "CEIKS1001", x: 200, y: 700 }] },
    { text: "Indian Knowledge Systems", items: [{ text: "Indian Knowledge Systems", x: 200, y: 620 }] },
    { text: "1 " + enrollment + " B+", items: [
      { text: "1", x: 20, y: 600 },
      { text: enrollment, x: 70, y: 600 },
      { text: "B+", x: 200, y: 600 },
    ] },
  ];
  const parsed = extractMatchingGrades(lines, enrollment);
  assert.deepEqual(parsed.grades, [
    { courseCode: "CEIKS1001", grade: "B+", courseName: "Indian Knowledge Systems" },
  ]);
});
