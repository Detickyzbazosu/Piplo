import { z } from 'zod'
import { tx, type Q } from './db.ts'
import { requireThat, type User, code } from './core.ts'
import { validateLesson } from '../content/compile.ts'
import { saveLesson } from './content.ts'
import { lessonSchema, accepts } from '../shared/model.ts'
const name = z.string().trim().min(1).max(100)
const language = z.object({
  code,
  name,
  locale: code,
  flag: z.string().regex(/^[A-Z]{2}$/),
  active: z.boolean(),
})
const prices = z.object({
  id: z.enum(['free', 'plus', 'premium']),
  name,
  monthly: z.number().int().min(0).max(100000),
  annual: z.number().int().min(0).max(1000000),
  currency: z.enum(['EUR', 'USD', 'GBP', 'CZK', 'PLN', 'CAD', 'AUD']),
  quota: z.number().int().min(0).max(500),
  discount: z.number().int().min(0).max(90),
  features: z.array(name).max(15),
  available: z.boolean(),
})
const platform = z.object({
  ads: z.boolean(),
  frequency: z.number().int().min(1).max(100),
  announcement: z.string().max(800),
  tutor: z.boolean(),
})
const editors = ['admin', 'teacher', 'editor'],
  reviewers = ['admin', 'reviewer']
export function authorize(role: string | undefined, action: string) {
  const roles: Record<string, string[]> = {
    view: [...editors, 'reviewer', 'support'],
    resolve: ['admin', 'support'],
    lesson: editors,
    create: editors,
    submit: editors,
    unitReview: reviewers,
    approve: reviewers,
    reject: reviewers,
  }
  requireThat(
    !!role && (roles[action] || ['admin']).includes(role),
    'Staff access required.',
  )
}
async function view(q: Q, role: string) {
  const data: any = {}
  if (role === 'admin' || role === 'support')
    data.reports = await q(
      'select id,message,created,closed from reports order by created desc limit 100',
    )
  if (role !== 'support') {
    data.languages = await q('select * from languages order by name')
    data.courses = await q('select * from courses order by id')
    data.tree =
      await q(`select lv.course,lv.cefr,s.title section,s.position section_no,u.title unit,u.position unit_no,u.id unit_id,u.objective unit_objective,u.paid,l.paid_override,r.verdict,r.feedback,l.position lesson_no,l.id,l.title,l.body,
 (select jsonb_agg(data order by position) from exercises where lesson=l.id) questions from levels lv join sections s on s.level=lv.id join units u on u.section=s.id join lessons l on l.unit=u.id left join unit_reviews r on r.unit=u.id order by lv.course,lv.cefr,s.position,u.position,l.position`)
    data.tree = data.tree.map(({ body, ...x }: any) => ({ ...x, ...body }))
  }
  if (role === 'admin') {
    data.audio = (
      await q("select value from settings where key='audio'")
    )[0].value
    data.audioUsage = (
      await q(
        "select coalesce(sum(chars),0) chars,coalesce(sum(estimated_micros),0) cost,count(*) filter(where state='ready') ready,count(*) filter(where state='failed') failed from voice_assets where created>=current_date",
      )
    )[0]
    data.users = await q(
      'select users.id,email,verified,disabled,role from users left join staff on users.id=staff.user_id where email is not null order by created desc limit 100',
    )
    data.plans = await q('select * from plans order by monthly')
    data.platform = (
      await q("select value from settings where key='platform'")
    )[0].value
    data.analytics = (
      await q(
        'select (select count(*) from users) profiles,(select count(*) from runs) sessions,(select sum(xp) from runs) xp,coalesce(sum(calls),0) tutor_calls,coalesce(sum(tokens),0) tokens from usage',
      )
    )[0]
    data.audit = await q('select * from audit order by created desc limit 80')
    data.errors = await q('select * from errors order by created desc limit 50')
  }
  return data
}
const importSchema = lessonSchema.extend({
  course: code,
  cefr: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  section: name,
  section_no: z.number().int().positive(),
  unit: name,
  unit_objective: z.string().trim().min(1).max(500).optional(),
  unit_no: z.number().int().positive(),
  lesson_no: z.number().int().positive(),
  paid: z.boolean(),
  id: code.optional(),
})
export async function admin(b: any, u: User) {
  const a = code.parse(b.action),
    v = b.value
  authorize(u.role, a)
  requireThat(u.verified)
  return tx(async (q) => {
    if (a === 'view') return view(q, u.role!)
    let subject = ''
    if (a === 'language') {
      const l = language.parse(v)
      subject = l.code
      await q(
        'insert into languages values($1,$2,$3,$4,$5) on conflict(code) do update set name=$2,locale=$3,flag=$4,active=$5',
        [l.code, l.name, l.locale, l.flag, l.active],
      )
    } else if (a === 'create') {
      const c = z
        .object({
          source: code,
          target: code,
          title: name,
          sample: z.boolean(),
        })
        .parse(v)
      requireThat(c.source !== c.target, 'Choose two different languages.', 400)
      subject = c.source + '_' + c.target
      await q(
        'insert into courses(id,source,target,title,sample,editor) values($1,$2,$3,$4,$5,$6)',
        [subject, c.source, c.target, c.title, c.sample, u.id],
      )
    } else if (a === 'audio') {
      const limit = z.number().int().min(0).max(1000000000)
      const config = z
        .object({ dailyCharacters: limit, dailyMicros: limit })
        .parse(v)
      await q("update settings set value=$1 where key='audio'", [
        JSON.stringify(config),
      ])
    } else if (a === 'access' || a === 'unitReview') {
      const [row] = await q(
        'select c.id,c.version,c.status,l.unit,r.editor from lessons l join units un on un.id=l.unit join sections se on se.id=un.section join levels lv on lv.id=se.level join courses c on c.id=lv.course left join unit_reviews r on r.unit=un.id where l.id=$1 for update of c',
        [code.parse(v.id)],
      )
      requireThat(
        row && row.version === b.version,
        'Refresh this course before changing it.',
        409,
      )
      subject = a === 'access' ? v.id : row.unit
      if (a === 'access') {
        const paid = z.boolean().nullable().parse(v.paid)
        await q('update lessons set paid_override=$2 where id=$1', [
          subject,
          paid,
        ])
        await q('update courses set version=version+1 where id=$1', [row.id])
      } else {
        requireThat(row.status === 'pending', 'Submit the course first.', 409)
        const verdict = z.enum(['approved', 'changes']).parse(v.verdict)
        const feedback = z.string().trim().min(10).max(1800).parse(v.feedback)
        requireThat(
          row.editor !== u.id,
          'A second reviewer must check this unit.',
        )
        await q(
          'update unit_reviews set verdict=$2,reviewer=$3,feedback=$4,updated=now() where unit=$1',
          [subject, verdict, u.id, feedback],
        )
      }
    } else if (a === 'lesson') {
      const l = importSchema.parse(v)
      subject = l.course
      const [c] = await q('select * from courses where id=$1 for update', [
        subject,
      ])
      requireThat(
        c && ['rejected', 'draft'].includes(c.status),
        'Return this course to draft before editing.',
      )
      requireThat(
        c.version === b.version,
        'Course changed. Refresh first.',
        409,
      )
      if (c.syllabus === 'regional-v1') {
        requireThat(l.unit_objective, 'Supply the learning objective.', 400)
        try {
          validateLesson(l)
        } catch (e) {
          requireThat(
            false,
            e instanceof Error ? e.message : 'Check this lesson.',
            400,
          )
        }
      }
      for (const e of l.questions)
        if (e.kind === 'match')
          requireThat(
            e.target.split(' | ').length === e.options.length &&
              accepts(e, e.options.join(' | ')),
            'Check the matching pairs.',
            400,
          )
        else if (e.options.length && e.kind !== 'build' && e.kind !== 'order')
          requireThat(
            e.options.some((o) => accepts(e, o)),
            'Each choice needs a valid option.',
            400,
          )
      const [lv] = await q(
        'insert into levels values($1,$2,$3) on conflict(course,cefr) do update set cefr=$3 returning id',
        [crypto.randomUUID(), subject, l.cefr],
      )
      const [se] = await q(
        'insert into sections values($1,$2,$3,$4) on conflict(level,position) do update set title=$3 returning id',
        [crypto.randomUUID(), lv.id, l.section, l.section_no],
      )
      const [un] = await q(
        'insert into units(id,section,title,position,paid,objective) values($1,$2,$3,$4,$5,$6) on conflict(section,position) do update set title=$3,paid=case when $7 then $5 else units.paid end,objective=$6 returning id',
        [
          crypto.randomUUID(),
          se.id,
          l.unit,
          l.unit_no,
          l.paid,
          l.unit_objective || l.unit,
          u.role === 'admin',
        ],
      )
      await q(
        "insert into unit_reviews(unit,editor) values($1,$2) on conflict(unit) do update set editor=$2,reviewer=null,verdict='draft',updated=now()",
        [un.id, u.id],
      )
      if (l.id)
        requireThat(
          (
            await q(
              'select 1 from lessons where id=$1 and unit=$2 and position=$3',
              [l.id, un.id, l.lesson_no],
            )
          ).length,
          'Use a new slot without id to add a lesson.',
          400,
        )
      await saveLesson(
        q,
        l.id || crypto.randomUUID(),
        un.id,
        l.lesson_no,
        lessonSchema.parse(v),
      )
      await q(
        "update courses set editor=$2,status='draft',version=version+1 where id=$1",
        [subject, u.id],
      )
    } else if (
      ['submit', 'approve', 'reject', 'publish', 'unpublish'].includes(a)
    ) {
      subject = code.parse(v)
      const [c] = await q('select * from courses where id=$1 for update', [
        subject,
      ])
      requireThat(
        c && c.version === b.version,
        'Refresh this course before changing it.',
        409,
      )
      const map: Record<string, [string[], string]> = {
        submit: [['draft', 'rejected'], 'pending'],
        approve: [['pending'], 'approved'],
        reject: [['pending'], 'rejected'],
        publish: [['approved'], 'published'],
        unpublish: [['published', 'approved', 'pending'], 'draft'],
      }
      requireThat(
        map[a][0].includes(c.status),
        'Invalid review transition.',
        409,
      )
      if (a === 'approve')
        requireThat(
          c.editor !== u.id,
          'A second reviewer must approve this course.',
        )
      if (a === 'approve' || a === 'publish') {
        const pending = await q(
          "select 1 from levels lv join sections se on se.level=lv.id join units un on un.section=se.id left join unit_reviews r on r.unit=un.id where lv.course=$1 and (r.verdict is distinct from 'approved' or r.reviewer is null or trim(un.objective)='') limit 1",
          [subject],
        )
        requireThat(
          !pending.length,
          'Every unit needs an objective and independent approval.',
          409,
        )
      }
      if (a === 'submit')
        requireThat(
          (
            await q(
              'select 1 from levels lv join sections se on se.level=lv.id join units un on un.section=se.id join lessons l on l.unit=un.id where lv.course=$1 and not coalesce(l.paid_override,un.paid) limit 1',
              [subject],
            )
          ).length,
          'Add a free lesson before submitting.',
          400,
        )
      await q('update courses set status=$2,version=version+1 where id=$1', [
        subject,
        map[a][1],
      ])
    } else if (a === 'plan') {
      const p = prices.parse(v)
      subject = p.id
      requireThat(
        p.id === 'free'
          ? p.monthly === 0 && p.annual === 0 && p.available
          : p.monthly > 0 && p.annual > 0,
        'Check free and paid plan prices.',
        400,
      )
      await q(
        'update plans set name=$2,monthly=$3,annual=$4,currency=$5,features=$6,available=$7,quota=$8,discount=$9 where id=$1',
        [
          p.id,
          p.name,
          p.monthly,
          p.annual,
          p.currency,
          JSON.stringify(p.features),
          p.available,
          p.quota,
          p.discount,
        ],
      )
    } else if (a === 'platform') {
      await q("update settings set value=$1 where key='platform'", [
        JSON.stringify(platform.parse(v)),
      ])
    } else if (a === 'resolve') {
      subject = z.string().uuid().parse(v)
      await q('update reports set closed=true where id=$1', [subject])
    } else if (a === 'disable') {
      subject = z.string().uuid().parse(v.id)
      requireThat(subject !== u.id)
      await q('update users set disabled=$2 where id=$1', [
        subject,
        z.boolean().parse(v.disabled),
      ])
      await q('delete from sessions where user_id=$1', [subject])
    } else requireThat(false, 'Unknown staff action.', 400)
    await q('insert into audit(actor,action,subject) values($1,$2,$3)', [
      u.id,
      a,
      subject,
    ])
    return {}
  })
}
