import { batches } from '../content/compile.ts'
import { regions, levels } from '../content/syllabus.ts'
import type { Q } from './db.ts'
import type { saveLesson } from './content.ts'
import { exercise, normalize } from '../shared/model.ts'
// Add retrieval, discrimination and production to the legacy sequence without changing prior exercise IDs.
async function extendFoundations(q: Q) {
  const lessons = await q(
    `select l.*,un.title topic,un.id uid from lessons l join units un on un.id=l.unit join sections se on se.id=un.section join levels lv on lv.id=se.level join courses c on c.id=lv.course where c.id in ('es','it','fr') and c.version=1 and c.status='draft' and l.id ~ '^(es|it|fr)u[0-9]+l[1-4]$'`,
  )
  for (const l of lessons) {
    for (const e of await q(
      "select id,data from exercises where lesson=$1 and data->>'kind'='blank'",
      [l.id],
    )) {
      const options = [
        ...new Map<string, string>(
          e.data.options.map((o: string) => [normalize(o), o]),
        ).values(),
      ]
      if (options.length !== e.data.options.length)
        await q('update exercises set data=$2 where id=$1', [
          e.id,
          JSON.stringify({ ...e.data, options }),
        ])
    }
    const words: string[][] = l.body.words
    const [a, b, c, d] = words
    const gloss = (w: string[]) => w.join(' → ')
    const extra = [
      {
        kind: 'listen',
        prompt: 'Which phrase do you hear?',
        target: c[0],
        accept: [c[0]],
        options: words.map((x) => x[0]),
        explain: gloss(c),
      },
      {
        kind: 'speak',
        prompt: 'Practise the closing phrase.',
        target: d[0],
        accept: [d[0]],
        explain: gloss(d) + ' · ' + l.body.note,
      },
      {
        kind: 'translate',
        prompt: b[1],
        target: b[0],
        accept: [b[0]],
        explain: gloss(b),
      },
      {
        kind: 'dictate',
        prompt: 'Listen and transcribe.',
        target: c[0],
        accept: [c[0]],
        explain: gloss(c),
      },
      {
        kind: 'match',
        prompt: 'Match these phrases.',
        target: [d, b, a].map((w) => w[0]).join(' | '),
        options: [d, b, a].map((w) => w[1]),
        accept: [[d, b, a].map((w) => w[1]).join(' | ')],
        explain: words.map(gloss).join(' · '),
      },
    ].map((x) => exercise.parse(x))
    const [{ n }] = await q(
      'select count(*)::int n from exercises where lesson=$1',
      [l.id],
    )
    for (let i = n; i < 10; i++)
      await q('insert into exercises values($1,$2,$3,$4)', [
        l.id + '-extra' + i,
        l.id,
        i + 1,
        JSON.stringify(extra[i - n]),
      ])
    await q('update units set objective=$2,paid=false where id=$1', [
      l.uid,
      'Use everyday expressions in context · ' + l.topic,
    ])
    await q('update lessons set body=body||$2::jsonb where id=$1', [
      l.id,
      JSON.stringify({
        objective: l.topic + ' · ' + l.title,
        ...(l.position === 4 ||
        l.id === 'itu1l2' ||
        l.id === 'fru1l2' ||
        l.id === 'fru2l1' ||
        l.id === 'itu2l1'
          ? { assessment: 'unit' }
          : {}),
      }),
    ])
  }
}
export async function expand(q: Q, save: typeof saveLesson) {
  if (!(await q("select 1 from settings where key='regional-v1'")).length) {
    await extendFoundations(q)
    await q(
      "insert into courses(id,source,target,title,preview) values('de','en','de','German in context',true) on conflict do nothing",
    )
    for (const [lang, accent] of Object.entries(regions)) {
      const [c] = await q(
        "update courses set accent=$2,syllabus='regional-v1',sample=false where id=$1 and version=1 and status='draft' and target=$1 and source='en' returning id",
        [lang, accent],
      )
      if (c)
        for (const level of levels)
          await q(
            'insert into levels values($1,$2,$3) on conflict do nothing',
            [lang + level, lang, level],
          )
    }
    await q("insert into settings values('regional-v1','true')")
  }
  const courses = await q(
    "select id from courses where syllabus='regional-v1' and status='draft'",
  )
  const known = new Set(
    (await q("select key from settings where key like 'batch-%'")).map(
      (x) => x.key,
    ),
  )
  const tasksPending = !(
    await q("select 1 from settings where key='regional-capstones-v1'")
  ).length
  for (const b of batches()) {
    const { lang, level, index } = b
    const section = lang + 'path' + level,
      id = section + 'u' + index
    if (!courses.some((c) => c.id === lang)) continue
    if (known.has('batch-' + id)) {
      if (tasksPending && b.lessons[7].task)
        await q(
          "update lessons set body=body||$2::jsonb where id=$1 and exists(select 1 from courses where id=$3 and version=1 and editor is null) and not exists(select 1 from unit_reviews where unit=$4 and (editor is not null or verdict<>'draft'))",
          [id + 'l8', JSON.stringify({ task: b.lessons[7].task }), lang, id],
        )
      continue
    }
    await q(
      'insert into sections values($1,$2,$3,$4) on conflict(id) do nothing',
      [section, lang + level, 'In conversation', 10],
    )
    await q(
      'insert into units(id,section,title,position,paid,objective) values($1,$2,$3,$4,$5,$6)',
      [
        id,
        section,
        b.objective,
        index,
        level !== 'A1',
        b.objective + ' · ' + b.grammar,
      ],
    )
    for (const [i, l] of b.lessons.entries()) {
      const lid = id + 'l' + (i + 1)
      await save(q, lid, id, i + 1, l)
      if (level !== 'A1' && index === 1 && i === 0)
        await q('update lessons set paid_override=false where id=$1', [lid])
    }
    await q("insert into settings values($1,'true')", ['batch-' + id])
  }
  if (tasksPending)
    await q("insert into settings values('regional-capstones-v1','true')")
  await q(
    'insert into unit_reviews(unit) select id from units on conflict do nothing',
  )
}
