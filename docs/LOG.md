# Implementation log
Track changes, checks and limits by phase here. Release status is internal development only.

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
