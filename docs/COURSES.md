# Regional courses for English speakers

This release contains original drafts for Spanish (Spain), German (Germany), Italian (Italy) and French (France). The objectives in [syllabus.ts](../content/syllabus.ts) cover the full planned sequence. Only the units in [content/units](../content/units) are playable in the new sequence. The same situation can teach different structures. For example, the morning routine focuses on separable prefixes in German, reflexive verbs in Spanish and Italian and elision in French.

| Level | New units per language | Target | Lessons per language | Next source file |
| --- | ---: | ---: | ---: | --- |
| A1 | 20 | 20 | 160 | Review from A1-01 |
| A2 | 5 | 25 | 40 | A2-06.txt · Check in at a hotel |
| B1 | 3 | 30 | 24 | B1-04.txt · Tell a family story |
| B2 | 3 | 35 | 24 | B2-04.txt · Discuss uncertainty |

The new paths contain **992 of 3,520 planned lessons**. Another 2,528 lessons would meet the numerical target. Revise this plan if pilots show gaps or excessive repetition. Existing A1 material remains accessible with the same lesson IDs. Its 54 lessons add 48 Spanish, three French and three Italian lessons. A clean database therefore contains 296 Spanish, 248 German, 251 Italian and 251 French lessons. All 1,046 lessons have 10–12 exercises, 10,708 in total. The Spanish foundation units appear before the new path. Scroll past the foundations to reach the conversation units. Numbers follow display order within each level. The flag in the header changes language. The lighthouse, sailboat, mountains and observatory mark the four levels. A checkmark means the lesson was completed. Open any available node, use Quick practice for a short review or choose Current lesson to return to the highlighted stop.

## Answers, corrections and resuming

- Underlined words have keyboard and touch controls. Escape dismisses a meaning. The speaker reads a whole line. Placement, level checks and unit assessments suppress word translations. The player shows explanations after checking.
- Accepted alternatives come from each exercise. Punctuation, spacing and case are normalized. For typing, dictation and translation, one internal insertion, omission or adjacent transposition in a word of at least six letters can count as a spelling slip. The player shows the expected spelling. Accents, initial letters and endings still matter. Report missing alternatives for editorial review.
- After the first pass, the player repeats missed exercises until all are right. A repeated miss goes to the back of the queue. Use the hint or guided answer on later attempts. No lives, delays or subscription are required for corrections. A free learner can use Practice → Mistake review for any accessible lesson. Due items appear first and can also be studied early.
- Save and pause records your selection, answer order, feedback and remaining review. Return to the same account and language to resume. Keep a working connection until the save finishes or use a previously downloaded course. Opening a second copy of the same lesson can cause a conflict. Reload to retrieve the latest saved version. An editorial version change can require restarting an unfinished lesson.
- Lesson credit is awarded once. With nine first tries right out of ten, the summary shows 90%, one corrected exercise and 19 XP even after several retries. New vocabulary lists entries introduced in completed lessons for the first time. Completed lessons, spaced exercise mastery and CEFR proficiency are separate measures.

## Learn and assess

Each scene follows two speakers across eight exchanges. New lines are introduced alongside earlier turns. Open Study dialogue & grammar to read the transcript, listen or practise a role. The eighth lesson revisits the unit and includes a listening inference question. Higher levels include longer writing and speaking tasks with an optional handoff to the tutor. Independent projects are ungraded. The academic study and its results are fictional.

The level check samples up to twelve tasks from the learner's accessible lessons. It records scores and practice history without marking a regular lesson complete. The server independently recreates the question set and checks the account, course version and answer IDs. Preview checks cover only unlocked material. This is formative practice. The scores do not establish CEFR proficiency.

Free includes all current A1 material and lesson one in the first unit of each higher level. Plus and Premium unlock the remaining lessons, offline course and audio storage, and accuracy by skill. Premium adds guided role recording and connected conversation and writing modes. AI needs a verified account, an enabled server and available quota. Simulated subscriptions remain local. The staff workspace supports unit defaults, per-lesson access overrides and generation limits. Content and cached audio requests enforce membership on the server. An offline copy can continue working until its local expiry while disconnected.

## Resume in the repository

Keep the four UTF-8 files in [content/glossary](../content/glossary) in sync with new material. Each line contains a lowercase word and a short English meaning separated by a vertical bar. Preserve diacritics and normalize curly apostrophes to straight ones. Run npm test to catch duplicates and missing vocabulary or transcript entries. Review meanings and idioms with a bilingual teacher.

1. Start with A2-06. Copy the structure of A2-05 into a new UTF-8 text file. Use the exact objective from the syllabus, then four language-specific grammar notes prefixed with es|, de|, it| and fr|. Add eight rows in the order below. Use a slash between turns and a tilde between legitimate target-language variants. Reserve these separators for the format.
2. Write an inference question, three choices with the best answer first, and a rationale in [checkpoints.ts](../content/checkpoints.ts). Add an original project in [compile.ts](../content/compile.ts) for B1 and B2. Prefer different communicative tasks and authentic forms over mechanically substituting nouns.
3. Run the batch test, then the full checks below. Inspect every translation, accepted variant, distractor, grammar note, speech segment and answer explanation with an English-speaking teacher and a qualified native speaker. Pilot difficulty and accent quality. Introduce assessment items unseen in practice before using scores for placement.
4. Restart after building. Fresh units seed once on unmodified regional draft courses. A batch key prevents overwriting teacher edits. Use the staff editor or a reviewed migration for corrections to an existing batch. Published courses and older customised installations require explicit editorial migration. Retain the previous IDs and check pending offline work.
5. Assign reviewer accounts, submit the course and open a lesson from each unit. Read all eight lessons, record review notes and approve or request changes. The last editor cannot approve their own unit. A course cannot be approved or published with pending unit reviews. See the [editor handbook](CONTENT.md) and [speech guide](SPEECH.md).

```text
Lesson title|English A/English B|Spanish A/Spanish B|German A/German B|Italian A/Italian B|French A/French B
```

```sh
node --import tsx --test tests/curriculum.test.ts
npm run mobile
npm test
npm run e2e
```

Checks catch missing fields, reused exercise signatures within a language, invalid choices or tile sets, absent audio text, missing objectives, order mismatches and invalid level tags. They cannot establish semantic accuracy or cultural appropriateness. Spoken responses use transcript matching and may reject legitimate variations. Teachers should extend accepted alternatives after review. The same instructional patterns recur across units.

For new languages or directions, keep the course source, target and regional voice locale separate. Add a language mapping, localized explanations, acceptable answer variants and voice assignments. This specific importer expects English with four ordered target columns. The general staff course editor also supports other pairs.
