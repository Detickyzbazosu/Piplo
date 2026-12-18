# Maintenance notes

## Main request paths

The default dashboard creates an anonymous cookie session. The welcome page is at /#welcome. The player runs inside the active route to avoid exposing answer submissions in history. Server routes are relative to the application origin. The native build can override the API origin at build time. Browser API calls use credentials, JSON POST and X-Piplo set to 1. Webhooks use a separate raw-body router. Only server files read private environment variables.

| Route | Authorization | Effect |
| --- | --- | --- |
| /api/state | Anonymous or authenticated | Create a guest if needed. Read profile, access, catalog, active course, statistics and notices |
| /api/auth | Depends on action | Register, verify, resend, sign in, reset password, end session or erase account |
| /api/begin and /signin/{provider} | Guest with provider configuration | Start a state-bound authorization code flow and validate the callback |
| /api/update | Current learner | Change allowed preferences, course and optional placement |
| /api/listen | Enrolled learner | Retrieve up to eight ready MP3s by fingerprint, with current plan and publication checks |
| /api/checkpoint | Enrolled learner | Validate access, course version, ordered first attempts and outstanding corrections, then save an unfinished lesson |
| /api/finish | Enrolled learner | Validate access, version and answer set, commit run, attempts, mastery and XP |
| /api/export and /api/report | Current learner | Return the authorized personal rows or file feedback |
| /api/tutor | Verified account with quota | Request educational help. Advanced modes require Premium. Staff draft generation checks role |
| /api/billing | Development only | Local test changes, optional Stripe Checkout or server-verified mobile restore |
| /webhooks/stripe | Verified Stripe test event | Reconcile subscription state against the provider |
| /api/admin | Verified staff | Read scoped administration data or perform audited changes |
| /health | Public | Check HTTP process availability |

## Relationships and transactions

A user owns a single profile and many sessions, enrollment records, notices and attempts. Registration upgrades the guest record in place. Sign-in to an existing account rotates the session without merging unrelated profiles. A language pair identifies a course. Levels, ordered sections, units, lessons and exercises form its curriculum. Lesson bodies store words and guidance. Question data carries explanations, alternatives and presentation. SQL views expose accepted answers, vocabulary and grammar topics. Content versions increase on editorial changes.

Migration 006 adds a row-protected draft per learner and lesson, per-run elapsed time and correction counts, and first response, successful correction and retry count per exercise. Existing completions keep their original scores. Older attempts have no answer text. Personal exports include these fields and drafts. The learning path derives unit and level totals from the existing lesson history and badges from credited runs.

The client uses a stable shuffle keyed by run and question ID. It saves submitted answers and transitions immediately, debounces text and tile changes, and requests a final save on page hide. The Pause action waits for confirmation. A newer revision takes priority, and simultaneous conflicting saves require a reload. The shared grading code validates all first attempts and corrections again at finish. Lesson completion removes the draft in the same transaction. A late save cannot reopen a finished run. Practice sessions and standalone level checks are independent of lesson completion. The encrypted download can queue both unfinished and finished lessons. Sync rechecks the account, access and content version.

The path uses one pass over the lesson list and a set of due exercises. Offscreen units use CSS content visibility with intrinsic size estimates. An intersection observer watches the current stop. The client still downloads the accessible course on startup.

The server checks each submitted question ID against that lesson. The first successful insert for a user and run UUID wins. A locked profile serializes concurrent attempts. A replay returns the prior stored result. A new complete lesson earns 10 XP plus up to 10 accuracy points. Repeating the same lesson gives no further lesson XP. Practice gives 5 XP per lesson and practice mode per server day. Calendar activity, streaks and badges derive from runs. Streaks count positive-credit days and stay visible until the day after a missed day. A streak never blocks study.

A missed item returns to level zero with a ten-minute delay. Correct reviews advance up to 120 days. Slower correct answers shorten the interval. Suggestions prioritize overdue items and current mistakes, with a smaller boost for goal-related topics or the next lesson. The deterministic schedule has no proficiency validation. Item history is associated with stable exercise IDs. Plan separate migration logic when replacing an item's learning objective.

Subscriptions use one current row per account and a separate event ledger. The access check uses active status plus a future expiration. Course bundle generation excludes question and word data for locked units. Replay and checkout recheck access on the server. An administrator may edit quotas, names, descriptions, prices in supported currencies, availability and discounts. Ledger events and current access remain separately auditable.

## Scaling sequence

1. Add request-level latency and query monitoring in a private environment. Measure cold start, time to first lesson, API bytes, session count, queue age and provider token cost per verified learner.
2. Replace full-history reads with daily summaries and cursor pagination. Fetch unit manifests separately from versioned lesson bodies. Fetch staff detail only on selection.
3. Move email delivery to a durable outbox. Add shared rate limiting and quotas, explicit auth key rotation, queue recovery and webhook replay tracking. Keep ordering guarantees for a single learner.
4. Introduce translation revisions per source language and reviewed media stored under private object keys. Publish immutable reviewed snapshots. Add independent proficiency validation before opening advanced levels.
