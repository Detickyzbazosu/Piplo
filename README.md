# Piplo

A working internal language-learning release for browsers, with iOS and Android project files. All educational content is awaiting human review. Live subscriptions and production advertising are disabled.

![Pip reading above the bay](public/bay.webp)

## Four regional course drafts

English speakers can study Spanish (Spain), German, Italian and French. Each language has 20 A1 units, five A2 units, three B1 units and three B2 units. With the earlier foundations, a fresh installation has **1,046 lessons and 10,708 exercises**. Every level is awaiting human review. See [coverage and next batches](docs/COURSES.md) and [neural speech setup](docs/SPEECH.md).

## Follow your path

Scroll from A1 to B2 on one illustrated path. The current lesson opens from the highlighted node or the dashboard. Use **Current lesson** to jump back after exploring. Each unit shows progress and the Plus badge identifies paid lessons.

Tap an underlined word for pronunciation, an English meaning and replay. Use the speaker for the complete line. Select **Exit → Save and pause** to continue on another signed-in device. Mistakes come back before the lesson ends. Hints grow more specific with each attempt. The summary keeps your first score separate from the corrections. **Practice → Mistake review** lets you revisit these exercises for free.

See the [learner guide](docs/COURSES.md) for grading details and the [speech guide](docs/SPEECH.md) for optional neural audio. Fresh checkouts use available regional device voices until recordings are prepared.

## Start locally

Use Node.js 24 LTS or a compatible newer release and npm. On Windows, double-click **Start Piplo.cmd** in the project folder. On the first run from an extracted archive it installs dependencies and builds the app. A terminal alternative, from this directory, is

```sh
npm ci
npm run build
npm start
```

Open [the learning dashboard](http://127.0.0.1:4180) or [the introduction](http://127.0.0.1:4180/#welcome). Use the same hostname each time to preserve your browser session. Keep the process running. Stop a terminal instance with Ctrl+C. For the pre-started desktop preview or a copy launched with the Windows launcher, double-click **Stop Piplo.cmd** and wait a few seconds for shutdown. A second copy must never share the same local database. Rebuild after client changes, then restart for server changes. No credentials or external database are required. The server applies migrations and imports the seed on first boot. The .data folder holds your local database. The source archive deliberately excludes accounts, downloads, logs, build products, installed dependencies and private keys.

## Five-minute walkthrough

1. Start a Spanish lesson. Answer, check, and read the feedback. Click the transcript option to learn without audio. Complete the lesson and refresh. The next lesson, XP and streak come from the server.
2. Open the account avatar and create an account to keep your guest progress. A new sign-in to a different account switches histories. In local development, email verification and reset links go to **.data-mail.log** in this folder unless SMTP is configured. Open the matching link within 30 minutes. Use fictitious test data.
3. Choose German, French or Italian using the flag. Scroll to the blue A2 sailboat. Try the preview, then select its second lesson. Try a Plus or Premium local test subscription, revisit the unit, and cancel under Membership. The default simulation never asks for card details. Free Spanish content stays available after mistakes. A clearly labeled test placement appears after every second completed lesson on Free by default.
4. With a paid test plan, go to Settings and download the selected course. After the service worker installs, try a lesson offline in the same browser. Reconnect while the app is open. The server checks its revision and membership before awarding credit. Do not clear browser data with pending work.
5. Try Practice, Library, AI Tutor and Progress. Guided dialogue works with no API key. Live AI requires explicit server configuration and a verified account. Optional rankings and reminders start off.

## Staff access

Create and verify a local account first. Stop the local app before opening its database with another process. Run the following from the project directory, substituting the verified address.

```sh
npm run admin -- teacher@example.com admin
npm start
```

Sign in with the verified account at [the staff workspace](http://127.0.0.1:4180/admin) or click Admin in the sidebar. Accepted roles are admin, editor, teacher, reviewer and support. Use remove in place of a role to revoke access. The operator command logs changes and has no default password. Assign a second account to review material you edit. See [the course guide](docs/CONTENT.md).

## Verification

- **npm test** runs TypeScript unit and HTTP integration tests with an isolated in-memory PostgreSQL engine. It needs loopback port 4197.
- **npm run e2e** starts a separate test server on port 4198 and runs Playwright. Build first. Chrome is the default. To use Playwright Chromium, install it with `npx playwright install chromium` and set CHROME_CHANNEL to chromium.
- **npm run mobile** type-checks, rebuilds web assets and syncs Capacitor. Set VITE_API_ORIGIN to an accessible HTTPS backend before running on a phone. A sync does not compile a native binary.
- **npm run migrate** applies migrations and checks a second pass. Run with the local server stopped.
- **npm audit** checks dependency advisories. The latest local verification is recorded in [the log](docs/LOG.md).

## Project map

| Location | Responsibility |
| --- | --- |
| client/ and public/ | React screens, design, speech, downloads and original art |
| shared/ | Lesson types, grading, retry queue, word segmentation, XP, intervals and local calendar |
| server/ | Express API, authentication, PostgreSQL, authorization, editor, billing, tutor |
| migrations/ and content/ | Relational schema, RLS, catalog and original exercises |
| android/ and ios/ | Capacitor projects with icons, permissions and native plugin wiring |
| tests/ and .github/workflows/ | Tests, CI and manual private staging |
| docs/ | Guides, ownership boundaries, limitations and release gates |

Read [architecture](docs/ARCHITECTURE.md), [known limitations](docs/LIMITS.md), [deployment](docs/DEPLOYMENT.md), [security](docs/SECURITY.md), [store checklist](docs/STORES.md), [roadmap](docs/ROADMAP.md) and [art provenance](docs/ART.md). The [source repository](https://github.com/Detickyzbazosu/Piplo) is public. Keep personal data, secrets, model files and rendered previews outside Git. Live services require separate configuration.


## Browser previews

[Desktop](docs/screens/desktop.png) · [Tablet](docs/screens/tablet.png) · [Phone](docs/screens/mobile.png) · [Word meanings](docs/screens/words.png) · [Corrections](docs/screens/corrections.png) · [B2 dialogue](docs/screens/dialogue.png)
