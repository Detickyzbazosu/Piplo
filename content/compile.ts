import { checkpoints } from './checkpoints.ts'
import fs from 'node:fs'
import { z } from 'zod'
import {
  blueprint,
  regions,
  levels,
  type Lang,
  type Level,
} from './syllabus.ts'
import { lessonSchema, exercise, normalize, accepts } from '../shared/model.ts'
type Q = z.infer<typeof exercise>
export type Body = z.infer<typeof lessonSchema>
export const languages = Object.keys(regions) as Lang[]
export type Batch = {
  lang: Lang
  level: Level
  index: number
  objective: string
  grammar: string
  lessons: Body[]
}
type Line = { native: string; en: string; accept: string[]; role: number }
type Scene = { title: string; a: Line; b: Line }
function line(raw: string, en: string, role: number) {
  const accept = raw?.split('~').map((t) => t.trim())
  if (!accept?.length || !en?.trim() || accept.some((x) => !x))
    throw Error('Missing translation')
  return { native: accept[0], en: en.trim(), accept, role }
}
function scene(row: string, index: number): Scene {
  const [title, en, ...texts] = row.split('|')
  if (
    texts.length !== 4 ||
    !title ||
    texts.some((t) => t.split('/').length !== 2) ||
    en.split('/').length !== 2
  )
    throw Error('Missing translation or wrong columns in ' + row)
  const [a, b] = texts[index].split('/'),
    [x, y] = en.split('/')
  return { title, a: line(a, x, 0), b: line(b, y, 1) }
}
const distinct = (a: string[]) => [
  ...new Map(a.map((x) => [normalize(x), x])).values(),
]
const tokens = (s: string) =>
  s.split(/\s+/).reduce<string[]>((words, t) => {
    if (/^[?!:;]$/.test(t) && words.length) words[words.length - 1] += ' ' + t
    else words.push(t)
    return words
  }, [])
function gloss(x: Line) {
  return x.native + ' → ' + x.en
}
const projects: Record<string, string> = {
  'B1-01':
    'Write a 70-word email confirming the new deadline, who checks the figures and when the client will receive each document. Then leave a brief voice message.',
  'B1-02':
    'Retell the misunderstanding from the cyclist’s point of view in 70–90 words. Distinguish the background from the turning point. Then explain how to avoid a repeat.',
  'B1-03':
    'Write a 90-word review for a school magazine. Describe one effect of the music or movement and justify your audience recommendation. Give a short spoken recommendation.',
  'B2-01':
    'Prepare a 140-word briefing for the library board. Explain the baseline problem and sample bias, propose a fairer comparison and defend a cautious headline aloud.',
  'B2-02':
    'Draft 130–160 words of meeting minutes. Include one objection, one compromise, the trial period and two measures of success. Restate the compromise informally to a colleague.',
  'B2-03':
    'Write a 120–150 word abstract of the fictional study. Include the question, volunteers, procedure, observed two-word difference and limitations. Avoid causal claims. Give a one-minute summary in everyday language.',
}
function questions(rows: Scene[], index: number, note: string, level: Level) {
  const row = rows[index],
    review = index === 7,
    advanced = level === 'B1' || level === 'B2'
  const past = (offset: number) => rows[(index + 8 - offset) % 8]
  const q: Q[] = []
  function item(
    kind: Q['kind'],
    x: Line,
    prompt: string,
    accept: string[],
    options: string[] = [],
    extra = '',
    target = x.native,
  ) {
    q.push({
      kind,
      target,
      prompt,
      accept,
      options,
      explain: [gloss(x), extra].filter(Boolean).join(' · '),
      speaker: x.role,
    })
  }
  function choices(x: Line, key: 'en' | 'native', answer = x[key]) {
    const pool = rows.map((r) => (x.role ? r.b : r.a)[key])
    const i = pool.indexOf(x[key])
    return distinct([answer, ...pool.slice(i + 1), ...pool.slice(0, i)]).slice(
      0,
      4,
    )
  }
  function meaning(x: Line, listen = false) {
    item(
      listen ? 'listen' : 'choice',
      x,
      listen ? 'Listen and choose the meaning.' : 'What does the speaker mean?',
      [x.en],
      choices(x, 'en'),
    )
  }
  function dialogue(r: Scene) {
    item(
      'dialogue',
      r.b,
      'Reply to “' + r.a.native + '”\nYour intention · ' + r.b.en,
      r.b.accept,
      choices(r.b, 'native'),
      gloss(r.a),
    )
  }
  function gap(x: Line, n: number) {
    const parts = tokens(x.native),
      idx = parts
        .map((w, i) => ({ w, i }))
        .filter(({ w }) => normalize(w).length > 2)
    const i = idx[n % idx.length]?.i ?? 0
    const word = parts[i]
    parts[i] = '___'
    const pool = rows
      .flatMap((r) => [r.a, r.b])
      .flatMap((y) => tokens(y.native))
      .filter((t) => normalize(t).length > 1)
    const options = distinct([word, ...pool.slice(n + 2), ...pool]).slice(0, 4)
    item('blank', x, parts.join(' ') + ' · ' + x.en, [word], options, note)
  }
  function build(x: Line) {
    const parts = tokens(x.native)
    if (parts.length < 2) item('translate', x, x.en, x.accept)
    else item('build', x, x.en, x.accept, parts)
  }
  function match(xs: Line[]) {
    const options = xs.map((x) => x.en)
    item(
      'match',
      xs[0],
      'Match the lines with their meanings.',
      [options.join(' | ')],
      options,
      xs.slice(1).map(gloss).join(' · '),
      xs.map((x) => x.native).join(' | '),
    )
  }
  function role(x: Line) {
    item('speak', x, 'Take this part in the conversation.', x.accept, [], note)
  }
  function write(x: Line) {
    item(
      'write',
      x,
      'Write this in the language you’re learning.\n' + x.en,
      x.accept,
      [],
      note,
    )
  }
  function hear(x: Line) {
    item('dictate', x, 'Transcribe the line you hear.', x.accept)
  }
  function cue(x: Line) {
    item(
      'context',
      x,
      'Choose the line that conveys “' + x.en + '”.',
      x.accept,
      choices(x, 'native'),
    )
  }
  function read(r: Scene) {
    const text = '— ' + r.a.native + '\n— ' + r.b.native
    item(
      'read',
      r.b,
      'Read the exchange. What was the reply?\n' + text,
      [r.b.en],
      choices(r.b, 'en'),
      gloss(r.a),
    )
  }
  // A new exchange alternates with recall of earlier turns. The final session samples the entire scene.
  meaning(row.a)
  if (review) {
    meaning(past(6).a, true)
    gap(row.a, 1)
    build(past(2).a)
    read(past(7))
    dialogue(row)
    match([past(7).a, past(4).b, past(1).a])
    hear(past(3).a)
    role(row.a)
    write(row.b)
    cue(past(6).a)
  } else {
    const back = index ? past(1) : row
    const older = index > 1 ? past(2) : row
    meaning(row.b, true)
    if (index % 2 === 0) {
      build(row.a)
      dialogue(row)
      gap(row.b, index)
    } else {
      gap(row.a, index)
      read(row)
      build(row.b)
    }
    if (index === 0) {
      cue(row.a)
      role(row.b)
      match([row.a, row.b])
      hear(row.a)
      write(row.b)
    } else {
      if (index % 3 === 0) match([back.a, row.b, older.b])
      else cue(back.b)
      if (index % 2 === 1) dialogue(row)
      else read(row)
      role(index % 2 ? row.a : row.b)
      if (index % 2) hear(back.b)
      else hear(back.a)
      if (advanced || index % 2) write(index % 2 ? row.b : older.a)
      else build(older.b)
    }
  }
  return q
}
export function compile(file: string, lang: Lang): Batch {
  const [level, number] = file.replace('.txt', '').split('-') as [Level, string]
  if (!levels.includes(level)) throw Error('Unexpected difficulty')
  const [title, ...lines] = fs
    .readFileSync('content/units/' + file, 'utf8')
    .trim()
    .split(/\r?\n/)
  const plan = blueprint(lang, level)[Number(number) - 1]
  if (!plan || title !== plan.objective)
    throw Error('Incorrect unit or difficulty ' + file)
  const note = lines
    .slice(0, 4)
    .find((x) => x.startsWith(lang + '|'))
    ?.slice(3)
  if (!note || lines.length !== 12) throw Error('Incomplete unit ' + file)
  const rows = lines.slice(4).map((x) => scene(x, languages.indexOf(lang)))
  const lessons = rows.map((r, i) => {
    const start =
      i === 7 ? 0 : Math.max(0, i - { A1: 0, A2: 1, B1: 2, B2: 3 }[level])
    const dialogue = rows.slice(start, i + 1).flatMap((x) => [x.a, x.b])
    const context = dialogue.map((x) => '— ' + x.native).join('\n')
    const items = questions(rows, i, note, level)
    if (i === 7) {
      const check = checkpoints[file.replace('.txt', '')]
      if (!check) throw Error('Missing listening checkpoint')
      const [prompt, correct, a, b, explain] = check
      items.push({
        kind: 'listen',
        prompt,
        target: r.b.native,
        script: context,
        accept: [correct],
        options: [correct, a, b],
        explain,
      })
    }
    return lessonSchema.parse({
      title: r.title,
      note,
      context,
      objective: plan.objective + ' · ' + r.title,
      assessment: i === 7 ? 'unit' : undefined,
      words: rows
        .slice(Math.min(start, Math.max(0, i - 2)), i + 1)
        .flatMap((x) => [x.a, x.b])
        .map((x) => [x.native, x.en]),
      questions: items,
      task:
        i === 7 && projects[file.slice(0, 5)]
          ? projects[file.slice(0, 5)] + ' Language focus · ' + plan.grammar
          : level === 'B2'
            ? 'Write 120–160 words on the decision raised in “' +
              r.title +
              '”. Present a counterargument and a qualified conclusion. Then give a one-minute spoken version using ' +
              plan.grammar +
              '.'
            : level === 'B1'
              ? 'Summarize the exchange in 60–80 words. Add a reason and a follow-up question using ' +
                plan.grammar +
                '.'
              : undefined,
    })
  })
  return { ...plan, lessons }
}
export function validateLesson(l: Body, seen = new Set<string>()) {
  if (!l.objective?.trim()) throw Error('Missing learning objective')
  if (
    l.questions.length < 10 ||
    l.questions.length > 18 ||
    !l.words.length ||
    !l.context
  )
    throw Error('Incomplete lesson')
  if (l.words.some((w) => w.some((x) => !x.trim())))
    throw Error('Missing translation')
  for (const e of l.questions) {
    const key = JSON.stringify([
      e.kind,
      normalize(e.prompt),
      normalize(e.target),
    ])
    if (seen.has(key)) throw Error('Duplicate exercise ' + key)
    seen.add(key)
    if (
      !e.explain ||
      !e.accept.every((a) => normalize(a)) ||
      !normalize(e.target)
    )
      throw Error('Incorrect answer or missing explanation')
    if (
      e.script &&
      (e.script !== l.context ||
        e.script
          .split('\n')
          .some((x) => !l.words.some((w) => w[0] === x.replace(/^— /, ''))))
    )
      throw Error('Broken audio reference in script')
    if (
      ['listen', 'dictate', 'speak'].includes(e.kind) &&
      !l.words.some((w) => w[0] === e.target)
    )
      throw Error('Broken audio reference ' + e.target)
    if (['match', 'build', 'order'].includes(e.kind)) {
      const sep = e.kind === 'match' ? ' | ' : ' '
      const possible =
        e.kind === 'match'
          ? e.target.split(sep).length === e.options.length &&
            accepts(e, e.options.join(sep))
          : e.accept.some((answer) => {
              const tiles = e.options.map(normalize)
              for (const part of tokens(answer)) {
                const index = tiles.indexOf(normalize(part))
                if (index === -1) return false
                tiles.splice(index, 1)
              }
              return true
            })
      if (!possible || e.options.length < 2)
        throw Error('Incorrect answer configuration ' + e.target)
    } else if (
      e.options.length &&
      (distinct(e.options).length !== e.options.length ||
        e.options.filter((o) => accepts(e, o)).length !== 1)
    )
      throw Error('Ambiguous answer ' + e.target)
  }
}
export function batches() {
  const result: Batch[] = []
  const files = fs
    .readdirSync('content/units')
    .filter((x) => x.endsWith('.txt'))
    .sort()
  for (const lang of languages) {
    const seen = new Set<string>()
    for (const file of files) {
      try {
        const b = compile(file, lang)
        for (const lesson of b.lessons) validateLesson(lesson, seen)
        result.push(b)
      } catch (e) {
        throw Error(lang + ' ' + file + ' ' + e)
      }
    }
  }
  return result
}
