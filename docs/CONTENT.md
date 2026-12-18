# Teacher and editor handbook

## Catalog and scope

The Spanish foundations draft uses English as the instruction language. It has 12 units with three focused lessons and one scenario review each. It introduces 192 phrase entries with 270 auto-graded prompts, including practice that revisits a phrase in another direction. The final unit includes a cumulative time-reference review. Each French and Italian sample contains three lessons and 15 questions. They demonstrate a free entry unit and a paid follow-up. A catalog of 21 languages and empty level slots does not imply 21 courses.

| Units | Communication | Language focus |
| --- | --- | --- |
| 1–3 | Greet, introduce, describe family and home | Present forms of ser and estar, hay, gender and plural agreement |
| 4–6 | Order breakfast, shop and arrange a meeting | Articles, quantities, adjective agreement, time and reflexives |
| 7–9 | Find a station, participate in class, make plans | Directions, modal verbs, gustar and ir a |
| 10–12 | Check in, explain a problem, talk about a trip | Tener, body parts, common simple past forms and plans |

The placement check samples receptive vocabulary and suggests an A1 starting unit. A learner may freely revisit earlier material. There is no validated proficiency test. Never advertise CEFR certification or full level coverage based on this seed.

## Add a course

1. Open the staff workspace. An administrator adds a language under Languages. Use a short unique code, a BCP 47 speech locale and an uppercase two-letter flag code. Unrecognized flag artwork falls back to letters. Set active to false to retire it without breaking learner history.
2. In Courses, edit the new course form. Choose two different language codes. Each direction has its own course. New courses use an ID such as sk_en. Write explanations in the source language. Mark short examples as samples.
3. Choose that course, select Import a lesson, and replace the example JSON with the lesson. Saving creates the level, section and unit if necessary. Positions start at one. Use an unused lesson number within the unit and omit id on insertion. Existing section and unit numbers identify shared containers. Editing their titles or paid status affects every lesson there. Keep at least one free unit. Never repurpose an existing lesson ID for a different objective.
4. Save, reopen and inspect. Edits increment the version and put the course into draft. Import is one lesson per save. To edit a lesson, select its title, retain id and position, and correct its JSON. Select the corresponding study language first if using AI drafting. The tutor uses the active learner course, so for a new unpublished language specify the direction explicitly and verify all output manually.
5. Submit the course. A reviewer checks the target text, every answer, question options, accessibility alternative, voice locale, grammar and cultural note. Record separate review evidence and reviewer qualifications outside the app. A reviewer distinct from the last recorded editor can approve or reject. An administrator publishes an approved course. Unpublishing returns it to draft. Seed drafts remain visible in development preview only. Publication state is per course, so editing published material requires taking it offline. Schedule accordingly.

## Import example

```json
{
  "course": "sk_en",
  "cefr": "A1",
  "section_no": 1,
  "section": "Začíname",
  "unit_no": 1,
  "unit": "Stretnutie",
  "paid": false,
  "lesson_no": 1,
  "title": "Pozdravy",
  "context": "Good morning, Eva! — Hello, Sam!",
  "note": "Good morning používame ráno.",
  "words": [["Good morning", "Dobré ráno"]],
  "questions": [{
    "kind": "choice",
    "prompt": "Čo znamená tento pozdrav?",
    "target": "Good morning",
    "accept": ["Dobré ráno"],
    "options": ["Dobré ráno", "Dobrú noc", "Ďakujem"],
    "explain": "Morning znamená ráno."
  }]
}
```

## Exercise conventions

Every question has a prompt, target, one or more accepted answers, options and an explanation. The player supplies some English instructions for specialized widgets. The checker folds case, whitespace and common punctuation. It preserves accents, so supply accepted regional and orthographic variants explicitly. Never offer a distractor that is also a natural answer.

- choice shows the target and answer options. listen reads the target and offers a transcript. dictate expects typed target-language text. translate uses the prompt as the phrase to translate.
- build and order expect tokens in options with at least one constructible answer. Include distractors sparingly. blank displays the gap and context. match separates target phrases with a space, vertical bar and space. Provide meanings in the corresponding order as options and one joined answer using the same delimiter.
- read, correct, context and dialogue put the full scenario in the prompt. Provide options or leave options empty for typed input. write uses enumerated answers. Open writing feedback is a separate connected tutor mode.
- image uses a trusted picture name such as door, coffee, apple, train, book or key. Use a meaningful screen reader alternative. speak accepts a device transcript or typing. The browser may lack voices or recognition.
- Test both right and wrong answers, keyboard access and no-audio use. Include at least one natural dialogue per unit. Review voice output on each intended platform.

Seed code is versioned in content/ and server/content.ts. The initial import is idempotent. Editing a seed file after import does not overwrite staff work. Add explicit migrations for future changes. Keep stable IDs, review changes to scheduling history and inspect submissions waiting offline before retiring material.
