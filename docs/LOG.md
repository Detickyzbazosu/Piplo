# Implementation log
Track changes, checks and limits by phase here. Release status is internal development only.

## Latest verification · regional courses

- The fresh in-memory import produced 1,046 lessons and 10,708 exercises. The regional paths cover 124 draft units. All 54 existing lessons passed the same structural checks after correcting a Spanish duplicate option and handling legitimate spare tiles.
- The latest run passed 17 TypeScript and HTTP tests, 11 Playwright tests and the mobile build and sync. The phone test exposed a course-switch race. The UI now waits for the selected course before offering lessons.
- Local CPU synthesis produced 820 MP3 files. A separate Chrome check confirmed that both German B2 dialogue requests succeeded, with no overflow at 390 pixels. In a separate in-memory database, a Plus test account downloaded 152 encrypted German clips in 19 requests. With the browser offline both dialogue turns completed as MP3 playback.
- The existing local database was backed up before migration and the loopback health check passed after restart. No live cloud storage, paid speech generation, connected tutoring, production billing, physical microphone, external PostgreSQL or native binary was tested here. Human review and regional pronunciation checks remain open. See [coverage and resume points](COURSES.md) and [speech operations](SPEECH.md).

## 1. Foundation
npm install and npm run migrate succeeded on PGlite. Idempotent schema. External PostgreSQL still requires staging validation.

## 2. Identity and brand
Salted password test passed. Added cookie rotation, email links, role bootstrap and original artwork. SMTP, federated login and account flows require further checks.

## 3. Lesson engine
Unit checks passed for alternatives, accents, credit, spacing and calendar transitions. Learning data API written. Fetches active course as a bundle for this release. Paginate before expanding.

## 4. Curriculum
Catalog checks and PGlite import ran. 48 Spanish lessons plus 6 sample lessons are drafts. No human review, validated CEFR coverage or certification. Empty levels are reserved for planning.

## 5. Learner experience
Type checks and scoring tests passed. Inspected Chrome images at 1440, 820 and 390. Addressed tablet overlap. Added practice, placement, account settings, weekly ranking, reminders and achievements. Rankings use display names by opt-in. Navigation labels only have the Slovak option.

## 6. Sandbox billing
Stripe signed-payload test and type checks passed. Production dependency audit reported zero known issues. Local time-limited test memberships, ad frequency, optional Stripe test checkout and RevenueCat Test Store adapters. No connected billing or store test. No production purchase paths.

## 7. Tutor and device speech
Unverified account rejection test passed. Added offline guided dialogue, browser speech, provider adapter, quota and tutor modes. No real API calls or microphone calibration. Transcript comparison cannot grade phonemes.

## 8. Staff workspace
Role matrix tests and type checking passed. JSON lesson editing, workflow, plan configuration, reports, analytics and append-only application audit actions implemented. Large-scale editorial pagination and cost reconciliation are outstanding.

## 9. Offline and mobile
Generated iOS and Android projects, icons and permission descriptions. npm run mobile passed web build and both cap sync steps. No Xcode or Android SDK available. Offline replay still to validate in Chrome.

## 10. Verification and fixes
The final run passed 12 unit and API tests and 10 Chrome tests. The browser suite includes a staff edit, offline replay, sign-in, paid cancellation, a free lesson, accessibility preferences and responsive checks at five widths. Fixed a tablet banner overflow, stale selectors, login navigation timing and an intermittent test crash caused by eagerly opening the development database. The complete npm audit reported zero known issues after upgrading sharp. TypeScript, Vite and both native syncs passed. A separate local backup reopened with 54 lessons. External provider authentication, native compilation, server PostgreSQL and public staging remain untested.

## 11. Handoff
Built, synced and passed 12 unit and integration tests again from a cleanly extracted archive with npm ci. Checked loopback health and reviewed desktop, tablet and phone captures after startup. Added private deployment and store checklists. No deployment, external transaction, actual store build, cloud database verification or publication was performed. See LIMITS.md for release blockers.
