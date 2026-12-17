const gradingSchemes = {
  current: [
    ["A+", 4], ["A", 3.75], ["A-", 3.5], ["B+", 3.25], ["B", 3], ["B-", 2.75],
    ["C+", 2.5], ["C", 2.25], ["D", 2], ["F", 0],
    ["S", 0], ["U", 0], ["P", 0], ["R", 0], ["I", 0], ["W", 0],
  ],
  legacy: [
    ["A+", 4], ["A", 4], ["A-", 3.7], ["B+", 3.3], ["B", 3], ["B-", 2.7],
    ["C+", 2.3], ["C", 2], ["C-", 1.7], ["D+", 1.3], ["D", 1], ["F", 0],
    ["S", 0], ["U", 0], ["P", 0], ["R", 0], ["I", 0], ["W", 0],
  ],
};

const scoreRanges = {
  current: {
    "A+": "80% and above", A: "75% to <80%", "A-": "70% to <75%",
    "B+": "65% to <70%", B: "60% to <65%", "B-": "55% to <60%",
    "C+": "50% to <55%", C: "45% to <50%", D: "40% to <45%", F: "Below 40%",
  },
  legacy: {
    "A+": "95%-100%", A: "90% to <95%", "A-": "87% to <90%",
    "B+": "83% to <87%", B: "80% to <83%", "B-": "77% to <80%",
    "C+": "73% to <77%", C: "70% to <73%", "C-": "67% to <70%",
    "D+": "63% to <67%", D: "60% to <63%", F: "Below 60%",
  },
};

const nonEarnedGrades = new Set(["F", "U", "R", "I", "W"]);
const seasonOrder = { Spring: 1, Summer: 2, Fall: 3 };
const schemeLabels = {
  legacy: "Up to Summer 2023 and from Spring 2027 scale",
  current: "Fall 2023 to Fall 2026 scale",
};
const deleteIconMarkup = '<svg class="delete-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 4h9M6 4V2.5h4V4m1.5 0-.5 9h-5L5.5 4m1.75 2.5v4m1.5-4v4" /></svg>';
const termList = document.querySelector("#term-list");
const scaleReference = document.querySelector("#scale-reference");
const scaleList = document.querySelector("#scale-list");
const priorCgpaInput = document.querySelector("#prior-cgpa");
const priorCreditsInput = document.querySelector("#prior-credits");
const saveStatus = document.querySelector("#save-status");
const themeToggle = document.querySelector("#theme-toggle");
const storageKey = "ewu-grade-companion:v1";
let nextTermId = 0;
let isRestoring = false;

function termScheme(term) {
  const year = Number(term.querySelector(".term-year").value);
  const season = term.querySelector(".term-season").value;
  return year >= 2027 || year < 2023 || (year === 2023 && season !== "Fall")
    ? "legacy"
    : "current";
}

function syncTermGradeOptions(term) {
  const scheme = termScheme(term);
  term.querySelectorAll(".grade-input, .retake-grade-input").forEach((select) => {
    const previousGrade = select.value;
    const availableGrade = gradingSchemes[scheme].some(([grade]) => grade === previousGrade)
      ? previousGrade
      : "";
    select.innerHTML = select.classList.contains("retake-grade-input")
      ? retakeGradeOptions(scheme, availableGrade)
      : gradeOptions(scheme, availableGrade);
    syncCustomSelect(select);
  });
}

function gradeOptions(scheme, selectedGrade = "") {
  return `<option value="">Grade</option>${gradingSchemes[scheme]
    .map(([grade]) => `<option value="${grade}"${grade === selectedGrade ? " selected" : ""}>${grade}</option>`)
    .join("")}`;
}

function getCustomMenu(custom) {
  return custom && (custom.customMenu || custom.querySelector(".custom-select-menu"));
}

function syncCustomSelect(select) {
  if (!select.classList.contains("custom-select-native")) return;
  const custom = select.closest(".custom-select");
  if (!custom) return;
  const menu = getCustomMenu(custom);
  const trigger = custom.querySelector(".custom-select-trigger");
  const selected = select.options[select.selectedIndex];
  trigger.textContent = selected ? selected.textContent : (select.getAttribute("aria-label") || "Select");
  menu.replaceChildren(...[...select.options].map((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `custom-select-option${option.value === select.value ? " selected" : ""}`;
    button.dataset.value = option.value;
    button.textContent = option.textContent;
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", option.value === select.value ? "true" : "false");
    button.addEventListener("click", () => {
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      syncCustomSelect(select);
      closeCustomSelect(custom);
    });
    return button;
  }));
}

function closeCustomSelect(custom) {
  if (!custom) return;
  custom.classList.remove("open");
  const menu = getCustomMenu(custom);
  if (!menu) return;
  menu.classList.remove("open");
  custom.querySelector(".custom-select-trigger").setAttribute("aria-expanded", "false");
}

function positionCustomSelect(custom) {
  const trigger = custom.querySelector(".custom-select-trigger");
  const menu = getCustomMenu(custom);
  if (!menu) return;
  const rect = trigger.getBoundingClientRect();
  const viewportPadding = 8;
  const width = Math.min(Math.max(rect.width, 140), window.innerWidth - viewportPadding * 2);
  menu.style.width = `${width}px`;
  const maxMenuHeight = Math.min(280, window.innerHeight * .48);
  menu.style.maxHeight = `${maxMenuHeight}px`;
  const naturalHeight = menu.scrollHeight || 220;
  const visibleHeight = Math.min(naturalHeight, maxMenuHeight) + 2;
  const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
  const spaceAbove = rect.top - viewportPadding;
  const opensAbove = visibleHeight > spaceBelow && spaceAbove > spaceBelow;
  const availableSpace = opensAbove ? spaceAbove : spaceBelow;
  const constrainedHeight = Math.max(80, Math.min(maxMenuHeight, availableSpace - 8));
  menu.style.maxHeight = `${constrainedHeight}px`;
  const menuHeight = Math.min(naturalHeight, constrainedHeight) + 2;
  let left = rect.left;
  if (left + width > window.innerWidth - viewportPadding) left = window.innerWidth - viewportPadding - width;
  if (left < viewportPadding) left = viewportPadding;
  const top = opensAbove ? rect.top - menuHeight - 6 : rect.bottom + 6;
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
  menu.classList.toggle("opens-above", opensAbove);
}

function enhanceCustomSelect(select) {
  if (!select || select.classList.contains("custom-select-native")) return;
  select.classList.add("custom-select-native");
  const custom = document.createElement("div");
  custom.className = "custom-select";
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "custom-select-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-label", select.getAttribute("aria-label") || "Select option");
  const menu = document.createElement("div");
  menu.className = "custom-select-menu";
  menu.setAttribute("role", "listbox");
  select.parentNode.insertBefore(custom, select);
  custom.append(select, trigger);
  document.body.append(menu);
  custom.customMenu = menu;

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    const willOpen = !custom.classList.contains("open");
    document.querySelectorAll(".custom-select.open").forEach((openCustom) => {
      if (openCustom !== custom) closeCustomSelect(openCustom);
    });
    if (willOpen) {
      syncCustomSelect(select);
      custom.classList.add("open");
      menu.classList.add("open");
      trigger.setAttribute("aria-expanded", "true");
      positionCustomSelect(custom);
    } else {
      closeCustomSelect(custom);
    }
  });
  trigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      trigger.click();
    }
  });
  select.addEventListener("change", () => syncCustomSelect(select));
  syncCustomSelect(select);
}

function retakeGradeOptions(scheme, selectedGrade = "") {
  const letterGrades = gradingSchemes[scheme].filter(([grade]) =>
    !["S", "U", "P", "R", "I", "W"].includes(grade)
  );
  return `<option value="">Grade</option>${letterGrades
    .map(([grade]) => `<option value="${grade}"${grade === selectedGrade ? " selected" : ""}>${grade}</option>`)
    .join("")}`;
}

function createCourseRow(scheme) {
  const row = document.createElement("div");
  row.className = "course-row course-grid";
  row.innerHTML = `
    <input class="course-code" type="text" aria-label="Course code or name" placeholder="e.g., CSE103" />
    <input class="course-credit" type="number" aria-label="Course credit cr" min="0" max="30" step="0.5" placeholder="cr" />
    <select class="grade-input" aria-label="Letter grade">${gradeOptions(scheme)}</select>
    <span class="gpa-credit" aria-label="Auto-calculated GPA credit gpacr">—</span>
    <span class="grade-points">—</span>
    <button class="remove-course" type="button" aria-label="Remove course">${deleteIconMarkup}</button>
  `;
  enhanceCustomSelect(row.querySelector(".grade-input"));
  return row;
}

function createRetakeRow(scheme, retake = {}) {
  const row = document.createElement("div");
  row.className = "retake-row retake-grid";
  row.innerHTML = `
    <input class="retake-code" type="text" aria-label="Retake course name (optional)" placeholder="Optional (e.g., CSE103)" />
    <select class="retake-grade-input previous-grade" aria-label="Previous grade">${retakeGradeOptions(scheme)}</select>
    <select class="retake-grade-input new-grade" aria-label="New grade">${retakeGradeOptions(scheme)}</select>
    <input class="retake-credit" type="number" aria-label="Retake course credit" min="0" max="30" step="0.5" placeholder="cr" />
    <span class="retake-points">—</span>
    <button class="remove-retake" type="button" aria-label="Remove retake course">${deleteIconMarkup}</button>
  `;
  row.querySelector(".retake-code").value = retake.code || "";
  row.querySelector(".previous-grade").value = retake.previousGrade || "";
  row.querySelector(".new-grade").value = retake.newGrade || "";
  row.querySelector(".retake-credit").value = retake.credit || "";
  enhanceCustomSelect(row.querySelector(".previous-grade"));
  enhanceCustomSelect(row.querySelector(".new-grade"));
  return row;
}

function addTerm(year = 2026, season = "Fall", courses = [{}], retakes = []) {
  const term = document.createElement("article");
  term.className = "term-card";
  term.dataset.termId = String(nextTermId++);
  term.innerHTML = `
    <div class="term-heading">
      <div class="term-title">
        <span class="term-index"></span>
        <label class="term-select-label">
          <span class="sr-only">Semester</span>
          <select class="term-season" aria-label="Semester">
            <option value="Spring">Spring</option>
            <option value="Summer">Summer</option>
            <option value="Fall">Fall</option>
          </select>
        </label>
        <input class="term-year" type="number" min="1900" max="2200" step="1" aria-label="Year" />
        <span class="scheme-badge"></span>
      </div>
      <button class="remove-term" type="button" aria-label="Remove semester">${deleteIconMarkup}</button>
    </div>
    <div class="course-entry">
      <div class="course-scroll">
        <div class="course-head course-grid" aria-hidden="true">
          <span>Course</span><span>cr</span><span>grd</span><span>gpacr</span><span>gp</span><span></span>
        </div>
        <div class="course-list"></div>
      </div>
      <button class="add-course" type="button"><span aria-hidden="true">＋</span> Add course</button>
    </div>
    <section class="retake-section" aria-label="Retake courses">
      <div class="retake-heading">
        <div><span>RETAKE COURSES</span><small class="retake-note">The new grade counts toward term GPA. Passing grades are replaced in CGPA; F retakes add credits to the denominator.</small></div>
      </div>
      <div class="retake-scroll">
        <div class="retake-grid retake-head" aria-hidden="true">
          <span>Course (optional)</span><span>Previous</span><span>New</span><span>cr</span><span>GP Δ</span><span></span>
        </div>
        <div class="retake-list"></div>
      </div>
      <button class="add-retake" type="button"><span aria-hidden="true">＋</span> Add retake course</button>
    </section>
    <div class="term-results">
      <div><span>Term GPA</span><strong class="term-gpa">0.00</strong></div>
      <div><span>Grade Point</span><strong class="term-points">0.00</strong></div>
      <div><span>GPA credits</span><strong class="term-gpacr">0.00</strong></div>
      <div><span>Credits Earned</span><strong class="term-earned">0.00</strong></div>
      <div class="term-cumulative"><span>CGPA after term</span><strong class="term-cgpa">0.00</strong></div>
    </div>
  `;
  term.querySelector(".term-season").value = season;
  term.querySelector(".term-year").value = String(year);
  enhanceCustomSelect(term.querySelector(".term-season"));
  const scheme = termScheme(term);
  courses.forEach((course) => {
    const row = createCourseRow(scheme);
    row.querySelector(".course-code").value = course.code || "";
    row.querySelector(".course-credit").value = course.credit || "";
    if (gradingSchemes[scheme].some(([grade]) => grade === course.grade)) {
      row.querySelector(".grade-input").value = course.grade;
    }
    term.querySelector(".course-list").append(row);
  });
  if (!courses.length) term.querySelector(".course-list").append(createCourseRow(scheme));
  retakes.forEach((retake) => term.querySelector(".retake-list").append(createRetakeRow(scheme, retake)));
  termList.append(term);
  calculate();
}

function readNonnegative(input, maximum = 30) {
  if (input.value.trim() === "") return { value: 0, valid: true };
  const value = Number(input.value);
  return { value, valid: Number.isFinite(value) && value >= 0 && value <= maximum };
}

function gradePointsForReport(gpaCredit, gradePoint) {
  // The supplied grade sheet truncates displayed course GP, e.g. 16.875 to 16.87.
  const precisePoints = Math.round((gpaCredit * gradePoint + Number.EPSILON) * 1000) / 1000;
  return Math.floor((precisePoints + 1e-9) * 100) / 100;
}

function renderScale() {
  scaleList.innerHTML = gradingSchemes[scaleReference.value]
    .map(([grade, points]) => `<div class="reference-grade" data-grade="${grade}"><span class="score-range">${scoreRanges[scaleReference.value][grade] || "—"}</span><strong>${grade}</strong><span class="grade-points">${points.toFixed(2)}</span></div>`)
    .join("");
}

function setSaveStatus(message, failed = false) {
  saveStatus.querySelector("span").textContent = message;
  saveStatus.classList.toggle("save-error", failed);
}

function isSavedState(value) {
  return value !== null && typeof value === "object" && [1, 2, 3, 4, 5, 6].includes(value.version) &&
    typeof value.priorCgpa === "string" && typeof value.priorCredits === "string" &&
    (value.version === 6 || typeof value.minimumCredits === "string") &&
    (value.version !== 5 || typeof value.priorEarnedCredits === "string") &&
    ["current", "legacy", "spring2027"].includes(value.scaleReference) &&
    (value.theme === "light" || value.theme === "dark") &&
    Array.isArray(value.terms) &&
    value.terms.every((term) => term && typeof term.year === "string" &&
      Object.prototype.hasOwnProperty.call(seasonOrder, term.season) &&
      Array.isArray(term.courses) &&
      term.courses.every((course) => course && typeof course.code === "string" &&
        typeof course.credit === "string" && typeof course.grade === "string") &&
      (value.version === 1 || (Array.isArray(term.retakes) &&
        term.retakes.every((retake) => retake && typeof retake.code === "string" &&
          typeof retake.previousGrade === "string" && typeof retake.newGrade === "string" &&
          typeof retake.credit === "string"))) &&
      (value.version < 3 || value.version >= 4 || (
        value.version === 3 &&
        ["courses", "aggregate"].includes(term.entryMode) &&
        term.aggregate && typeof term.aggregate.gpa === "string" &&
        typeof term.aggregate.gpacr === "string" && typeof term.aggregate.earned === "string"
      )));
}

function getSavedState() {
  return {
    version: 6,
    priorCgpa: priorCgpaInput.value,
    priorCredits: priorCreditsInput.value,
    scaleReference: scaleReference.value,
    theme: document.body.classList.contains("dark-theme") ? "dark" : "light",
    terms: [...termList.querySelectorAll(".term-card")].map((term) => ({
      year: term.querySelector(".term-year").value,
      season: term.querySelector(".term-season").value,
      courses: [...term.querySelectorAll(".course-row")].map((row) => ({
        code: row.querySelector(".course-code").value,
        credit: row.querySelector(".course-credit").value,
        grade: row.querySelector(".grade-input").value,
      })),
      retakes: [...term.querySelectorAll(".retake-row")].map((row) => ({
        code: row.querySelector(".retake-code").value,
        previousGrade: row.querySelector(".previous-grade").value,
        newGrade: row.querySelector(".new-grade").value,
        credit: row.querySelector(".retake-credit").value,
      })),
    })),
  };
}

function saveState() {
  if (isRestoring) return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(getSavedState()));
    const savedAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setSaveStatus(`Saved on this device · ${savedAt}`);
  } catch (error) {
    const message = error && error.name === "QuotaExceededError"
      ? "Device storage is full; changes were not saved."
      : "Local save is unavailable in this browser.";
    setSaveStatus(message, true);
  }
}

function restoreState() {
  let rawState;
  try {
    rawState = window.localStorage.getItem(storageKey);
  } catch (error) {
    setSaveStatus("Local save is unavailable in this browser.", true);
    return false;
  }
  if (rawState === null) return false;

  let state;
  try {
    state = JSON.parse(rawState);
  } catch (error) {
    setSaveStatus("Saved data could not be read. Reset to clear it.", true);
    return false;
  }
  if (!isSavedState(state)) {
    setSaveStatus("Saved data has an invalid format. Reset to clear it.", true);
    return false;
  }

  isRestoring = true;
  priorCgpaInput.value = state.priorCgpa;
  priorCreditsInput.value = state.priorCredits;
  scaleReference.value = state.scaleReference === "spring2027" ? "legacy" : state.scaleReference;
  document.body.classList.toggle("dark-theme", state.theme === "dark");
  themeToggle.setAttribute("aria-label", state.theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  termList.replaceChildren();
  nextTermId = 0;
  state.terms.forEach((term) => addTerm(
    term.year,
    term.season,
    term.courses,
    term.retakes || []
  ));
  if (!state.terms.length) addTerm();
  isRestoring = false;
  renderScale();
  calculate();
  setSaveStatus("Restored from this device");
  return true;
}

function calculate() {
  const terms = [...termList.querySelectorAll(".term-card")];
  const priorCgpa = readNonnegative(priorCgpaInput, 4);
  const priorCredits = readNonnegative(priorCreditsInput, Number.POSITIVE_INFINITY);
  const priorCgpaEmpty = priorCgpaInput.value.trim() === "";
  const priorCreditsEmpty = priorCreditsInput.value.trim() === "";
  const hasPriorBaseline = !priorCgpaEmpty && !priorCreditsEmpty;
  const priorBaselineValid = (priorCgpaEmpty && priorCreditsEmpty) ||
    (hasPriorBaseline && priorCgpa.valid && priorCredits.valid);
  priorCgpaInput.classList.toggle("invalid-input", !priorBaselineValid || (!priorCgpaEmpty && !priorCgpa.valid));
  priorCreditsInput.classList.toggle("invalid-input", !priorBaselineValid || (!priorCreditsEmpty && !priorCredits.valid));

  const results = terms.map((term) => {
    const scheme = termScheme(term);
    const gradeMap = new Map(gradingSchemes[scheme]);
    term.querySelector(".scheme-badge").textContent = schemeLabels[scheme];

    let points = 0;
    let gpacr = 0;
    let earned = 0;
    let hasGrades = false;
    let invalid = false;
    const courseRecords = [];

    term.querySelectorAll(".course-row").forEach((row) => {
      const courseCredit = readNonnegative(row.querySelector(".course-credit"));
      const grade = row.querySelector(".grade-input").value;
      const gradePoint = gradeMap.get(grade);
      const gpaCredit = grade && !["S", "U", "P", "R", "I", "W"].includes(grade)
        ? courseCredit.value
        : 0;
      const inputsValid = courseCredit.valid && (!grade || gradePoint !== undefined);
      invalid ||= !inputsValid;
      row.classList.toggle("invalid-row", !inputsValid);

      if (!grade) {
        row.querySelector(".grade-points").textContent = "—";
        row.querySelector(".gpa-credit").textContent = "—";
        return;
      }

      hasGrades = true;
      const coursePoints = inputsValid ? gradePointsForReport(gpaCredit, gradePoint) : 0;
      row.querySelector(".gpa-credit").textContent = inputsValid ? gpaCredit.toFixed(2) : "!";
      row.querySelector(".grade-points").textContent = inputsValid ? coursePoints.toFixed(2) : "!";
      if (inputsValid) {
        points += coursePoints;
        gpacr += gpaCredit;
        if (!nonEarnedGrades.has(grade)) earned += courseCredit.value;
        courseRecords.push({
          code: row.querySelector(".course-code").value.trim().toUpperCase(),
          grade,
          points: coursePoints,
          credit: courseCredit.value,
          });
        }
      });

    const regularCodes = new Set(courseRecords.map((course) => course.code));
    const retakeRows = [...term.querySelectorAll(".retake-row")];
    const retakeCodeCounts = new Map();
    retakeRows.forEach((row) => {
      const code = row.querySelector(".retake-code").value.trim().toUpperCase();
      if (code) retakeCodeCounts.set(code, (retakeCodeCounts.get(code) || 0) + 1);
    });
    const retakes = [];
    let retakePoints = 0;
    let retakeCredits = 0;

    retakeRows.forEach((row) => {
      const code = row.querySelector(".retake-code").value.trim().toUpperCase();
      const previousGrade = row.querySelector(".previous-grade").value;
      const newGrade = row.querySelector(".new-grade").value;
      const courseCredit = readNonnegative(row.querySelector(".retake-credit"));
      const hasInput = Boolean(code || previousGrade || newGrade || row.querySelector(".retake-credit").value.trim());
      const duplicateCode = Boolean(code && (retakeCodeCounts.get(code) > 1 || regularCodes.has(code)));
      const isRetakeGrade = (grade) => gradeMap.has(grade) &&
        !["S", "U", "P", "R", "I", "W"].includes(grade);
      const inputsValid = !hasInput || (
        courseCredit.valid && isRetakeGrade(previousGrade) && isRetakeGrade(newGrade) && !duplicateCode
      );
      invalid ||= !inputsValid;
      row.classList.toggle("invalid-row", !inputsValid);

      if (!hasInput) {
        row.querySelector(".retake-points").textContent = "—";
        return;
      }
      if (!inputsValid) {
        row.querySelector(".retake-points").textContent = "!";
        return;
      }

      const credit = courseCredit.value;
      const newPoints = gradePointsForReport(credit, gradeMap.get(newGrade));
      const previousPoints = gradePointsForReport(credit, gradeMap.get(previousGrade));
      const difference = newPoints - previousPoints;
      row.querySelector(".retake-points").textContent = `${difference > 0 ? "+" : ""}${difference.toFixed(2)}`;
      retakePoints += newPoints;
      retakeCredits += credit;
      retakes.push({
        code,
        previousGrade,
        newGrade,
        credit,
        previousPoints,
        newPoints,
        row,
      });
      hasGrades = true;
    });

    const totalTermPoints = points + retakePoints;
    const termGpacr = gpacr + retakeCredits;

    const termGpa = termGpacr > 0 ? totalTermPoints / termGpacr : 0;
    term.querySelector(".term-gpa").textContent = termGpa.toFixed(2);
    term.querySelector(".term-points").textContent = totalTermPoints.toFixed(2);
    term.querySelector(".term-gpacr").textContent = termGpacr.toFixed(2);
    term.querySelector(".term-earned").textContent = earned.toFixed(2);
    return {
      element: term,
      year: Number(term.querySelector(".term-year").value) || 0,
      season: term.querySelector(".term-season").value,
      points: totalTermPoints,
      gpacr,
      earned,
      termGpa,
      hasGrades,
      invalid,
      courseRecords,
      retakes,
    };
  });

  const chronological = [...results].sort((a, b) =>
    a.year - b.year || seasonOrder[a.season] - seasonOrder[b.season] ||
    Number(a.element.dataset.termId) - Number(b.element.dataset.termId)
  );
  const baselineCredits = priorBaselineValid && hasPriorBaseline ? priorCredits.value : 0;
  let cumulativePoints = baselineCredits * (priorBaselineValid ? priorCgpa.value : 0);
  let cumulativeGpacr = baselineCredits;
  let cumulativeEarned = 0;
  const previousAttempts = new Map();
  const unnamedAttempts = [];
  let hasUnmatchedRetake = false;
  chronological.forEach((result) => {
    let replacedPoints = 0;
    let excludedRetakePoints = 0;
    let failedRetakeCredits = 0;
    let newlyEarnedRetakeCredits = 0;
    const applicableRetakes = [];
    const claimedAttempts = new Set();
    result.retakes.forEach((retake) => {
      let previousAttempt = retake.code ? previousAttempts.get(retake.code) : null;
      if (!retake.code) {
        const matchingAttempts = [...previousAttempts.values(), ...unnamedAttempts].filter((attempt) =>
          attempt.grade === retake.previousGrade && attempt.credit === retake.credit &&
          !claimedAttempts.has(attempt)
        );
        if (matchingAttempts.length && matchingAttempts.every((attempt) =>
          attempt.points === matchingAttempts[0].points
        )) {
          previousAttempt = matchingAttempts[0];
        }
      }
      const matchedAttempt = previousAttempt && previousAttempt.grade === retake.previousGrade;
      if (!matchedAttempt && retake.previousGrade !== "F" && !hasPriorBaseline) {
        hasUnmatchedRetake = true;
        result.invalid = true;
        excludedRetakePoints += retake.newPoints;
        retake.row.classList.add("invalid-row");
        retake.row.querySelector(".retake-points").textContent = "!";
        return;
      }
      replacedPoints += matchedAttempt ? previousAttempt.points : retake.previousPoints;
      if (matchedAttempt) {
        claimedAttempts.add(previousAttempt);
        const difference = retake.newPoints - previousAttempt.points;
        retake.row.querySelector(".retake-points").textContent = `${difference > 0 ? "+" : ""}${difference.toFixed(2)}`;
      }
      if (retake.previousGrade === "F" && !matchedAttempt) failedRetakeCredits += retake.credit;
      if (retake.previousGrade === "F" && retake.newGrade !== "F") newlyEarnedRetakeCredits += retake.credit;
      applicableRetakes.push(retake);
    });

    cumulativePoints += result.points - replacedPoints - excludedRetakePoints;
    cumulativeGpacr += result.gpacr + failedRetakeCredits;
    const termEarned = result.earned + newlyEarnedRetakeCredits;
    cumulativeEarned += termEarned;
    result.element.querySelector(".term-earned").textContent = termEarned.toFixed(2);
    const cgpa = cumulativeGpacr > 0 ? cumulativePoints / cumulativeGpacr : 0;
    result.element.querySelector(".term-cgpa").textContent = hasUnmatchedRetake ? "N/A" : cgpa.toFixed(2);

    result.courseRecords.forEach((course) => {
      if (course.code) previousAttempts.set(course.code, course);
      else unnamedAttempts.push(course);
    });
    applicableRetakes.forEach((retake) => {
      const attempt = {
        code: retake.code,
        grade: retake.newGrade,
        points: retake.newPoints,
        credit: retake.credit,
      };
      if (retake.code) previousAttempts.set(retake.code, attempt);
      else unnamedAttempts.push(attempt);
    });
  });

  const completedTerms = chronological.filter((result) => result.hasGrades);
  const latest = completedTerms[completedTerms.length - 1];
  const overallCgpa = cumulativeGpacr > 0 ? cumulativePoints / cumulativeGpacr : 0;
  document.querySelector("#latest-gpa").textContent = latest ? latest.termGpa.toFixed(2) : "N/A";
  const hasCgpaResult = latest || (hasPriorBaseline && priorBaselineValid);
  document.querySelector("#overall-cgpa").textContent = hasCgpaResult && !hasUnmatchedRetake ? overallCgpa.toFixed(2) : "N/A";
  document.querySelector("#summary-credits").textContent =
    latest ? cumulativeEarned.toFixed(2) : "N/A";

  const hasInvalidRows = results.some((result) => result.invalid);
  const hasInvalid = hasInvalidRows || !priorBaselineValid;
  let resultNote;
  if (hasInvalid) {
    if (hasUnmatchedRetake && !hasPriorBaseline) {
      resultNote = "A retake of a passing grade needs your prior CGPA and credits, or the earlier attempt in a previous semester.";
    } else if (hasInvalidRows) {
      resultNote = "Fix the highlighted course or retake rows. Enter a valid grade and credit.";
    } else {
      resultNote = "Enter both prior CGPA (0–4) and credits.";
    }
  } else if (latest) {
    const hasRetakes = completedTerms.some((result) => result.retakes.length > 0);
    resultNote = `Calculated course results for ${completedTerms.length} semester${completedTerms.length === 1 ? "" : "s"}${hasRetakes ? "; retake adjustments included" : ""}.`;
  } else if (hasPriorBaseline) {
    resultNote = "Previous results are included as a baseline. Add course grades for a new semester.";
  } else {
    resultNote = "Enter your previous CGPA and credits, or add course grades.";
  }
  document.querySelector("#result-note").textContent = resultNote;
}

termList.addEventListener("input", (event) => {
  const target = event.target;
  if (target.matches(".term-season, .term-year")) syncTermGradeOptions(target.closest(".term-card"));
  calculate();
  saveState();
});

termList.addEventListener("change", (event) => {
  const target = event.target;
  const term = target.closest(".term-card");
  if (term && target.matches(".term-season, .term-year")) syncTermGradeOptions(term);
  calculate();
  saveState();
});

termList.addEventListener("click", (event) => {
  const target = event.target;
  const term = target.closest(".term-card");
  if (!term) return;

  if (target.closest(".add-course")) {
    term.querySelector(".course-list").append(createCourseRow(termScheme(term)));
    calculate();
    saveState();
  } else if (target.closest(".add-retake")) {
    term.querySelector(".retake-list").append(createRetakeRow(termScheme(term)));
    calculate();
    saveState();
  } else if (target.closest(".remove-retake")) {
    target.closest(".retake-row").remove();
    calculate();
    saveState();
  } else if (target.closest(".remove-course")) {
    target.closest(".course-row").remove();
    calculate();
    saveState();
  } else if (target.closest(".remove-term")) {
    term.remove();
    if (!termList.querySelector(".term-card")) addTerm();
    calculate();
    saveState();
  }
});

document.querySelector("#add-term").addEventListener("click", () => {
  addTerm(2026, "Fall");
  saveState();
});
priorCgpaInput.addEventListener("input", () => {
  calculate();
  saveState();
});
priorCreditsInput.addEventListener("input", () => {
  calculate();
  saveState();
});
scaleReference.addEventListener("change", () => {
  renderScale();
  saveState();
});
themeToggle.addEventListener("click", () => {
  const darkTheme = document.body.classList.toggle("dark-theme");
  themeToggle.setAttribute("aria-label", darkTheme ? "Switch to light theme" : "Switch to dark theme");
  saveState();
});
document.querySelector("#reset").addEventListener("click", () => {
  termList.replaceChildren();
  priorCgpaInput.value = "";
  priorCreditsInput.value = "";
  addTerm(2026, "Fall");
  try {
    window.localStorage.removeItem(storageKey);
    setSaveStatus("Saved data cleared");
  } catch (error) {
    setSaveStatus("Could not clear local save.", true);
  }
});

enhanceCustomSelect(scaleReference);
renderScale();
document.addEventListener("click", (event) => {
  if (!event.target.closest(".custom-select")) {
    document.querySelectorAll(".custom-select.open").forEach(closeCustomSelect);
  }
});
window.addEventListener("resize", () => {
  document.querySelectorAll(".custom-select.open").forEach(positionCustomSelect);
});
window.addEventListener("scroll", () => {
  document.querySelectorAll(".custom-select.open").forEach(positionCustomSelect);
}, true);
if (!restoreState()) {
  addTerm(2026, "Fall");
  if (!saveStatus.classList.contains("save-error")) setSaveStatus("Auto-save on this device");
}
