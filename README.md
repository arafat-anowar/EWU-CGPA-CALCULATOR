# EWU Grade Companion

A lightweight, browser-based GPA and CGPA calculator for East West University (EWU) students. Add courses by semester, check term and cumulative results, and review the grading scale used for each term.

> **Unofficial student tool.** Results are estimates to help with planning. Always use your official EWU grade sheet and academic rules for final decisions.

## Open the calculator

- **Live site:** [arafat-anowar.github.io/EWU-CGPA-CALCULATOR](https://arafat-anowar.github.io/EWU-CGPA-CALCULATOR/)
- **Run locally:** download or clone this repository, then open `index.html` in a modern browser.

The app is a static website: no installation, build step, backend, or package manager is required. Internet access is only needed for the hosted version and the optional web font.

## Features

- Calculate semester GPA and cumulative CGPA from course credits and letter grades.
- Add multiple semesters; cumulative calculations process them in chronological order.
- Enter an existing CGPA and its total GPA credits as a starting baseline.
- Add retakes, with an optional course name or code.
- Automatically select the grading scheme based on the semester.
- View course grade points, GPACR, semester totals, credits earned, and a final summary.
- Save entries and theme preference in the current browser using local storage.
- Switch between light and dark themes; use the layout on desktop and mobile.

## How to use

1. If you already have results from earlier semesters, enter **Current CGPA (Before this semester)** and **Total Credits Completed**. These must describe the same previous results.
2. Add a semester and choose its season and year.
3. For each course, enter the credit value and select its letter grade. A course title or code is optional.
4. Add more semesters, courses, or retakes as needed. Results update as you edit.
5. To start over, use **Clear data**.

If you enter a previous CGPA baseline, do not also enter those same earlier semesters as course-by-course data; that would count them twice.

### Retakes

The new grade contributes to the retake semester GPA. For CGPA, a retake replaces the earlier attempt's grade points when the earlier course is available in the entered semesters. If the earlier attempt is not available, a previous CGPA baseline is needed for a passing-grade retake. An F retake adds its credits to the CGPA denominator; a passing new grade also adds earned credits.

## Grading schemes

The calculator selects a scheme for each semester:

- **Up to Summer 2023 and from Spring 2027:** legacy scheme.
- **Fall 2023 through Fall 2026:** current scheme.

The displayed score range and grade points are:

### Current scheme

| Score range | Grade | Grade points |
| --- | :---: | ---: |
| 80% and above | A+ | 4.00 |
| 75% to <80% | A | 3.75 |
| 70% to <75% | A- | 3.50 |
| 65% to <70% | B+ | 3.25 |
| 60% to <65% | B | 3.00 |
| 55% to <60% | B- | 2.75 |
| 50% to <55% | C+ | 2.50 |
| 45% to <50% | C | 2.25 |
| 40% to <45% | D | 2.00 |
| Below 40% | F | 0.00 |

### Legacy scheme

| Score range | Grade | Grade points |
| --- | :---: | ---: |
| 95%–100% | A+ | 4.00 |
| 90% to <95% | A | 4.00 |
| 87% to <90% | A- | 3.70 |
| 83% to <87% | B+ | 3.30 |
| 80% to <83% | B | 3.00 |
| 77% to <80% | B- | 2.70 |
| 73% to <77% | C+ | 2.30 |
| 70% to <73% | C | 2.00 |
| 67% to <70% | C- | 1.70 |
| 63% to <67% | D+ | 1.30 |
| 60% to <63% | D | 1.00 |
| Below 60% | F | 0.00 |

Special grades (S, U, P, R, I, and W) are available in course entries but do not have a numeric score range in the reference table. Only letter grades A–F count toward GPACR; F has zero grade points but remains in the GPA denominator.

## Calculation notes

- **Course grade points (GP):** course credits × grade-point value. Displayed course GP is truncated to two decimal places to match the supplied grade-sheet examples.
- **GPACR:** credits for courses graded A–F, including F. Special grades do not add to GPACR.
- **Term GPA:** total term GP ÷ total term GPACR.
- **CGPA:** cumulative GP ÷ cumulative GPACR, including any previous CGPA baseline and applicable retake adjustments.
- **Credits earned:** passing credits in the course entries. Failed and non-passing attempts do not add earned credits.

## Saving and privacy

Calculator data is stored in this browser's `localStorage`; it is not uploaded to a server by the app. Saved data is specific to the browser and website origin:

- Data saved on the GitHub Pages site is separate from data saved when opening the local `index.html` file.
- Other browsers, devices, and private/incognito sessions do not share the saved data.
- Clearing site data or browser storage may remove saved entries.
- Use **Clear data** to remove the calculator's saved state from the current origin.

## Project files

| Path | Purpose |
| --- | --- |
| `index.html` | Page structure and calculator controls |
| `app.js` | Grading rules, calculations, retakes, and local saving |
| `styles.css` | Responsive layout, components, and themes |
| `assets/` | EWU logo and campus image used by the interface |

## Disclaimer

East West University may revise its grading rules. The scales in this project are provided for convenience and may not cover every program-specific or policy exception. Confirm your grades and credits against official EWU records.
