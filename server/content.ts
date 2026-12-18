import { expand } from './expansion.ts'
import { applied, workshop } from '../content/workshops.ts'
import { languages, catalog } from '../content/courses.ts'
import { tx, type Q } from './db.ts'
import type { lessonSchema } from '../shared/model.ts'
import type { z } from 'zod'
export async function saveLesson(
  q: Q,
  id: string,
  unit: string,
  position: number,
  l: z.infer<typeof lessonSchema>,
) {
  const { questions, title, ...body } = l
  await q('delete from lesson_audio where lesson=$1', [id])
  await q(
    'insert into lessons(id,unit,title,position,body) values($1,$2,$3,$4,$5) on conflict(id) do update set title=excluded.title,body=excluded.body',
    [id, unit, title, position, JSON.stringify(body)],
  )
  await q('delete from exercises where lesson=$1', [id])
  await q(
    "insert into exercises select $1::text||'-'||n,$1,n::int,d from jsonb_array_elements($2::jsonb) with ordinality as x(d,n)",
    [id, JSON.stringify(questions)],
  )
}
export async function seed() {
  await tx(async (q) => {
    if (process.env.DATABASE_URL)
      await q('select pg_advisory_xact_lock(174933)')
    if (!(await q("select 1 from settings where key='seed1'")).length) {
      for (const l of languages)
        await q(
          'insert into languages(code,name,locale,flag) values($1,$2,$3,$4) on conflict do nothing',
          l,
        )
      for (const c of catalog) {
        await q(
          "insert into courses(id,source,target,title,sample,preview) values($1,'en',$1,$2,$3,true)",
          [c.id, c.title, c.id !== 'es'],
        )
        for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])
          await q('insert into levels values($1,$2,$3)', [
            c.id + level,
            c.id,
            level,
          ])
        for (const [i, unit] of c.units.entries()) {
          const section = c.id + 's' + Math.floor(i / 4),
            uid = c.id + 'u' + (i + 1)
          await q(
            'insert into sections values($1,$2,$3,$4) on conflict do nothing',
            [
              section,
              c.id + 'A1',
              ['Basics', 'Daily life', 'Out in the world'][Math.floor(i / 4)],
              Math.floor(i / 4) + 1,
            ],
          )
          await q(
            'insert into units(id,section,title,position,paid) values($1,$2,$3,$4,$5)',
            [uid, section, unit.title, i + 1, i > 0 && c.id !== 'es'],
          )
          for (const [p, l] of unit.lessons.entries())
            await saveLesson(q, uid + 'l' + (p + 1), uid, p + 1, l)
        }
      }
      await q("insert into settings values('seed1','true')")
    }
    if (!(await q("select 1 from settings where key='workshop1'")).length) {
      const [course] = await q(
        "select * from courses where id='es' and status='draft' and version=1",
      )
      if (course) {
        for (let i = 1; i <= 12; i++) {
          for (let j = 1; j <= 4; j++) {
            const id = 'esu' + i + 'l' + j
            const entry = j === 4 ? applied[i - 1] : workshop(id)
            if (entry)
              await q(
                'insert into exercises values($1,$2,6,$3) on conflict do nothing',
                [id + '-6', id, JSON.stringify(entry)],
              )
          }
        }
      }
      await q("insert into settings values('workshop1','true')")
    }
    if (!(await q("select 1 from settings where key='pairs1'")).length) {
      const items = await q(
        "select l.id,l.body from lessons l join units un on un.id=l.unit join sections se on se.id=un.section join levels lv on lv.id=se.level join courses c on c.id=lv.course where c.id='es' and l.position=2 and c.status='draft' and c.version=1",
      )
      for (const l of items) {
        const words: string[][] = l.body.words
        const target = words.map((w) => w[0]).join(' | '),
          options = words.map((w) => w[1])
        const entry = {
          kind: 'match',
          target,
          prompt: 'Match each phrase to its meaning.',
          options,
          accept: [options.join(' | ')],
          explain: words.map(([a, b]) => a + ' = ' + b).join(' · '),
        }
        await q(
          "insert into exercises select $1||'-pairs',$1,coalesce(max(position),0)+1,$2 from exercises where lesson=$1 on conflict do nothing",
          [l.id, JSON.stringify(entry)],
        )
      }
      await q("insert into settings values('pairs1','true')")
    }
    await expand(q, saveLesson)
  })
}
