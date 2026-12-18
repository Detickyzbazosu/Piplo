# Security and privacy release gates

Internal development only. No external penetration test, jurisdictional review or WCAG audit has been performed.

Lesson drafts contain partially typed responses and completed attempts keep submitted text, including speech transcripts when submitted as answers. Treat these records as private learner data. Keep API bodies out of logs. Learner export includes these records and account erasure cascades to them. Determine an appropriate retention period before deployment.

## Implemented controls

- scrypt with a random salt, N 131072, r 8, p 1 and constant-time comparison. See the [OWASP password storage guide](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Limit concurrent authentication load in staging and provision memory accordingly.
- Opaque 30-day HttpOnly cookies. Hashed single-use verification and recovery links expire after 30 minutes. Password replacement invalidates sessions. Web federation checks single-use state, nonce, issuer, audience, signature, expiration and verified address. A matching address alone never links a new provider.
- Helmet, JSON body limits, request header and origin checks, parameterized SQL, authenticated staff checks, server-side grading, signed Stripe events and transactional repeat prevention. Never grant the browser direct database access.
- Learner transactions switch roles. PostgreSQL policies filter profiles, attempts, scores, enrollments, payment history and other user records. Privileged routes rely on application authorization and a trusted private owner connection. Audit access to both. The owner bypasses learner policies. Production hardening should separate migrations and operational privileges.
- Course downloads use AES-GCM with a non-extractable CryptoKey in the same IndexedDB origin. This protects the stored bytes against casual copying. Code running in that origin can still use the key. It is not hardware-backed protection or DRM. The static service worker caches no API responses. Cached paid lessons expire with the saved access period. Reconnection rechecks enrollment, revision and access. A stale revision can require a new attempt.
- No third-party ads or behavioral tracking. Static test placements only after a completed lesson. Optional ranking shows the display name and weekly XP. No microphone request before interaction. Text alternatives are available.

## Owner checklist before processing real learner data

- [ ] Verify custom domain, trusted proxy path, TLS and strict transport policy. Restrict native origins to intended builds and test cross-site cookies on actual devices. Replace in-process rate limits with shared limits, signed device sessions and layered abuse controls for public traffic.
- [ ] Set up a secret manager, rotation, private database network, no public table grants, separate billing and staff roles, phishing-resistant staff MFA and recurring role reviews. Run the full integration suite against deployed PostgreSQL. Recheck policies after every migration.
- [ ] Confirm mail ownership, bounce handling and token redaction. Restrict access to local development mail. Never copy dev links or local data into production. Define deletion, retention, recovery and appeal procedures for disabled accounts and abandoned guests. Delete expired sessions and codes on a scheduled job.
- [ ] Review consent, minimum ages, parental authorization, minors’ ranking participation, community safety, advertising, processor contracts, data residency and GDPR rights with qualified counsel for each market. Assess whether a DPIA is needed. Complete the draft notices in the app. Verify external provider data deletion and backup retention.
- [ ] Run threat modeling, dependency scanning, a focused independent audit and accessibility testing with people using assistive technology. Protect against prompt misuse, add input and output safety evaluation, cap spend globally and test incident response before enabling AI.
- [ ] Configure encrypted backups. Test restores in isolation regularly. Alert on error rates, webhook delays, cost spikes and queue conflicts. The current database error table is basic monitoring only. No secrets or message payloads belong in telemetry.
- [ ] Validate payments against provider sandbox transactions, out-of-order events, refunds, renewals, identity changes and concurrent checkout. Entitlements in this build are for sandbox evaluation only. Never reuse test data for a live release.

## Incident handling

Disable the affected feature, revoke credentials, preserve minimal evidence, establish the affected population and engage the owner’s legal and security contacts. Restore to a new database, compare record counts and access boundaries, and verify recovery on a private host before shifting traffic. Document decisions, remedies and notification obligations.
