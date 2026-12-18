# Scope and known limitations

This is an internal, executable initial release. The roadmap checkboxes cover development milestones. They do not certify the full commercial brief.

| Area | Available for evaluation | Still required |
| --- | --- | --- |
| Content | Four regional drafts, 20 A1, 5 A2, 3 B1 and 3 B2 units per language, unit and course approval | Qualified teacher review, expanded writing, natural alternate answers, rigorous examinations, calibrated placement, additional teaching languages and advanced courses |
| Speech | Word meanings, word and sentence neural previews, regional Azure adapter, device fallback, local replay, transcript comparison and offline MP3 caching | Glossary review, remaining renders, accent and pronunciation review, live private storage verification and microphone testing across devices |
| Platform | Responsive browser app, shared TypeScript client, generated Xcode and Gradle projects, native sync | Physical-device verification, native login callbacks, speech permissions, compiled signed packages and store testing |
| Accounts | Guest study, email credentials, verification and reset links, export, erasure, optional web identity providers | Real SMTP and OIDC integration tests, Apple token revocation, provider unlinking, MFA and user lifecycle jobs |
| Practice | Spacing by item, speed and error history, lessons suggested by goal and queue, guided dialogues, speech transcription, flashcards | Validated grammar and vocabulary mastery, free-form semantic scoring, calibrated phoneme feedback, larger adaptive assessment bank |
| Progress | Resumable lessons, mandatory corrections, server-scored first attempts, daily goals, XP, badges, avatar choices, feathers, quests and optional weekly table | A spending system, streak protection, full league seasons and additional safeguards for public competition |
| Plans | Local simulated periods, revocation, gating, configurable plan metadata, history and test provider adapters | Live renewals, optional trials, store-specific purchasing and pricing, refunds, full plan migration, external sandbox verification and reconciliation. Feature lists are descriptive. Access rules still use stable tier IDs |
| AI | Keyless scripted practice and an optional server-side OpenAI integration with daily quotas, tutor modes and draft generation | Connected model evaluation, moderation and red-team review, cost attribution, advanced personalized study plans and pronunciation analysis |
| Advertising | Frequency-controlled static test messages after free lessons | Provider integration, regional consent, eligibility checks and any optional placements. No live tracking |
| Offline | One encrypted active course, drafts, queued answers, server replay, revision and expiry checks | Multiple simultaneous downloads, keychain hardening, device logout propagation and automatic resolution of changed content. Sync requires a valid session with the original user. Offline screen time counts toward the day of sync |
| Operations | Staff roles, lesson JSON editor, review and publication, reports, audit, usage counts, backups, CI definitions | Production deployment, distributed rate limiting, managed recovery drills, external monitoring, least-privilege separation, staged course revisions and load tests |
| Interface | Responsive English UI, optional Slovak navigation labels, high-level native-language preference, browser reminders during open sessions | Full message localization, additional writing systems and RTL testing, scheduled push delivery, independent accessibility evaluation and complete legal review |

## Technical constraints

The local embedded database supports one server process. Use a private PostgreSQL server for multi-instance work. Production mode requires a database URL and HTTPS and hides all seed drafts. A fresh production database therefore has no learner-visible course until editorial approval and publication.

The client receives answer keys for immediate feedback and offline study. The API validates submitted answers and derives XP. The experience is for practice and cannot serve as a secure examination. The active course, review data and run history currently load as bundles. Use pagination, per-unit manifests, durable queue conflict handling and materialized summaries before large-scale deployment. Staff data lists have limited history windows. Avoid editing published material in place while learners still have cached versions.

Only run this preview with non-sensitive test data. No owner credentials, hosting, payment, provider account, legal approval or public deployment are included.
