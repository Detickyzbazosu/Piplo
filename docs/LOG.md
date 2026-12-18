# Implementation log
Track changes, checks and limits by phase here. Release status is internal development only.

## 1. Foundation
npm install and npm run migrate succeeded on PGlite. Idempotent schema. External PostgreSQL still requires staging validation.

## 2. Identity and brand
Salted password test passed. Added cookie rotation, email links, role bootstrap and original artwork. SMTP, federated login and account flows require further checks.

## 3. Lesson engine
Unit checks passed for alternatives, accents, credit, spacing and calendar transitions. Learning data API written. Fetches active course as a bundle for this release. Paginate before expanding.
