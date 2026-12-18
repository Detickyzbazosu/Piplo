import { isDeepStrictEqual } from 'node:util'
import {
  draftSchema,
  validDraft,
  grade,
  type Draft,
} from '../shared/journey.ts'
import { z } from 'zod'
import { tx, production, type Q } from './db.ts'
import {
  requireThat,
  visible,
  defaults,
  code,
  prefs,
  type User,
} from './core.ts'
import { assess, schedule, points, submit } from '../shared/model.ts'
export const join =
  ' from lessons l join units un on un.id=l.unit join sections se on se.id=un.section join levels lv on lv.id=se.level join courses c on c.id=lv.course join languages lang on lang.code=c.target '
export async function planFor(q: Q, id: string) {
  const [row] = await q(
    "select plan from subscriptions where user_id=$1 and expires>now() and status='active'",
    [id],
  )
  return row?.plan || 'free'
}
export async function state(u: User) {
  const data = await tx(async (q) => {
    const id = u.id,
      plan = await planFor(q, id)
    const [p] = await q('select * from profiles where user_id=$1', [id])
    const courses = await q(
      'select c.*,lang.name,coalesce(c.accent,lang.locale) locale,lang.flag from courses c join languages lang on lang.code=c.target where ' +
        visible +
        " order by (c.id='es') desc,lang.name",
    )
    const course = courses.find((c) => c.id === p.course) || courses[0]
    if (course && p.course !== course.id) {
      p.course = course.id
      await q('update profiles set course=$2 where user_id=$1', [id, course.id])
      await q(
        'insert into enrollments(user_id,course) values($1,$2) on conflict do nothing',
        [id, course.id],
      )
    }
    const runs = await q('select * from runs order by created desc')
    const done = new Set(
      runs.filter((r) => r.kind === 'lesson').map((r) => r.lesson),
    )
    const rows = course
      ? await q(
          'select l.id,l.title,l.position,l.unit,l.body,un.title heading,un.objective unit_objective,coalesce(l.paid_override,un.paid) paid,se.title section,lv.cefr,c.version,dense_rank() over(order by lv.cefr,se.position,un.position)::int as number ' +
            join +
            'where c.id=$1 order by lv.cefr,se.position,un.position,l.position',
          [course.id],
        )
      : []
    const questions = course
      ? await q(
          'select e.* ' +
            join +
            'join exercises e on l.id=e.lesson where c.id=$1 and (not coalesce(l.paid_override,un.paid) or $2) order by e.position',
          [course.id, plan !== 'free'],
        )
      : []
    const byLesson = new Map<string, any[]>()
    for (const e of questions)
      byLesson.set(e.lesson, [...(byLesson.get(e.lesson) || []), e])
    const lessons = rows.map(({ body, ...l }) => {
      const locked = l.paid && plan === 'free'
      return {
        ...l,
        done: done.has(l.id),
        locked,
        ...(locked ? { words: [] } : body),
        questions: (byLesson.get(l.id) || []).map((e) => ({
          ...e.data,
          id: e.id,
        })),
      }
    })
    const audio: Record<
      string,
      { slot: number; id: string; engine: string }[]
    > = Object.create(null)
    if (course)
      for (const x of await q(
        'select distinct a.phrase,a.slot,a.fingerprint as id,v.engine ' +
          join +
          "join lesson_audio a on a.lesson=l.id join voice_assets v on v.fingerprint=a.fingerprint where c.id=$1 and v.state='ready' and v.locale=coalesce(c.accent,lang.locale) and ($2 or not coalesce(l.paid_override,un.paid))",
        [course.id, plan !== 'free'],
      )) {
        ;(audio[x.phrase] ??= []).push({
          slot: x.slot,
          id: x.id,
          engine: x.engine,
        })
      }
    const [settings] = await q(
      "select value from settings where key='platform'",
    )
    const [usage] = await q('select calls from usage where day=current_date')
    const [placement] = await q(
      'select placement from enrollments where course=$1',
      [p.course],
    )
    return {
      profile: { ...p, prefs: { ...defaults, ...p.prefs } },
      courses,
      languages: await q('select * from languages where active order by name'),
      lessons,
      drafts: (
        await q('select payload from lesson_drafts order by updated desc')
      )
        .map((x) => x.payload)
        .filter((d: Draft) =>
          lessons.some(
            (l) => l.id === d.lesson && l.version === d.version && !l.locked,
          ),
        ),
      breakdown:
        plan === 'free' || !course
          ? undefined
          : await q(
              "select lv.cefr,e.data->>'kind' kind,count(*) filter(where a.correct)::int correct,count(*)::int attempts " +
                join +
                "join exercises e on e.lesson=l.id join attempts a on a.exercise=e.id where c.id=$1 group by lv.cefr,e.data->>'kind' order by lv.cefr,kind",
              [course.id],
            ),
      audio,
      runs,
      placement: placement?.placement,
      mastery: await q(
        'select *,due<=now() as ready from mastery order by due',
      ),
      plan,
      plans: await q('select * from plans order by monthly'),
      subscription: (
        await q(
          'select plan,period,expires,provider,status,renew from subscriptions',
        )
      )[0],
      payments: await q(
        'select kind,details,created from payments order by created desc limit 25',
      ),
      notices: await q('select * from notices order by created desc limit 30'),
      usage: usage?.calls || 0,
      platform: settings.value,
    }
  }, u.id)
  const league = data.profile.prefs.league
    ? await tx((q) =>
        q(
          "select left(p.name,20) as name,sum(xp)::int as xp from runs r join profiles p using(user_id) where p.prefs->>'league'='true' and r.created>=date_trunc('week',now()) group by r.user_id,p.name order by xp desc limit 30",
        ),
      )
    : []
  return {
    ...data,
    providers,
    league,
    email: u.email,
    verified: u.verified,
    role: u.role,
    ai: !!process.env.OPENAI_API_KEY && data.platform.tutor,
    stripe: !!process.env.STRIPE_SECRET_KEY,
    local: !production,
  }
}
export async function update(b: any, u: User) {
  const { name, course, settings, placement } = z
    .object({
      name: z.string().trim().min(1).max(40).optional(),
      course: code.optional(),
      settings: prefs.optional(),
      placement: z.number().int().min(1).max(999).optional(),
    })
    .parse(b)
  return tx(async (q) => {
    if (course) {
      requireThat(
        (
          await q(
            'select c.id from courses c join languages lang on c.target=lang.code where c.id=$1 and ' +
              visible,
            [course],
          )
        ).length,
        'Course unavailable',
      )
      await q(
        'insert into enrollments(user_id,course,placement) values($1,$2,$3) on conflict(user_id,course) do update set placement=coalesce($3,enrollments.placement)',
        [u.id, course, placement ?? null],
      )
    }
    await q(
      'update profiles set name=coalesce($2,name),course=coalesce($3,course),prefs=prefs||$4::jsonb where user_id=$1',
      [u.id, name ?? null, course ?? null, JSON.stringify(settings || {})],
    )
    return {}
  }, u.id)
}
export async function checkpoint(input: any, u: User) {
  const d = draftSchema.parse(input)
  return tx(async (q) => {
    await q('select user_id from profiles where user_id=$1 for update', [u.id])
    if ((await q('select 1 from runs where id=$1', [d.id])).length)
      return { finished: true }
    const [lesson] = await q(
      'select coalesce(l.paid_override,un.paid) paid,c.version ' +
        join +
        'join enrollments en on c.id=en.course where l.id=$1 and ' +
        visible,
      [d.lesson],
    )
    requireThat(
      lesson && (!lesson.paid || (await planFor(q, u.id)) !== 'free'),
      'Lesson unavailable.',
    )
    requireThat(lesson.version === d.version, 'Reopen the updated lesson.', 409)
    const items = (
      await q('select * from exercises where lesson=$1 order by position', [
        d.lesson,
      ])
    ).map((e) => ({ ...e.data, id: e.id }))
    requireThat(validDraft(d, items), 'Invalid lesson position.', 400)
    const [old] = await q('select payload from lesson_drafts where lesson=$1', [
      d.lesson,
    ])
    if (old?.payload.version === d.version) {
      const current = old.payload as Draft
      requireThat(
        current.id === d.id,
        'A lesson is already open on another device. Reload to resume.',
        409,
      )
      if (current.revision > d.revision) return { stale: true }
      if (current.revision === d.revision) {
        requireThat(
          isDeepStrictEqual(current, d),
          'This lesson changed on another device. Reload to continue.',
          409,
        )
        return { saved: true }
      }
      requireThat(
        current.answers.every((a, i) => d.answers[i]?.value === a.value) &&
          current.corrections.every((a, i) => d.corrections[i]?.id === a.id),
        'Progress changed. Reload to resume.',
        409,
      )
    }
    await q(
      'insert into lesson_drafts(user_id,lesson,payload) values($1,$2,$3) on conflict(user_id,lesson) do update set payload=$3,updated=now()',
      [u.id, d.lesson, JSON.stringify(d)],
    )
    return { saved: true }
  }, u.id)
}
export async function finish(input: any, u: User) {
  const b = submit.parse(input)
  return tx(async (q) => {
    const uid = u.id
    await q('select user_id from profiles where user_id=$1 for update', [uid])
    const [prev] = await q('select * from runs where id=$1', [b.id])
    if (prev) return { ...prev, replayed: true }
    const [lesson] = await q(
      'select coalesce(l.paid_override,un.paid) paid,l.title,c.version,c.id course,lv.cefr ' +
        join +
        'join enrollments en on c.id=en.course where l.id=$1 and ' +
        visible,
      [b.lesson],
    )
    requireThat(lesson, 'Enroll in this course first.')
    requireThat(
      lesson.version === b.version,
      'This lesson has changed. Please open it again.',
      409,
    )
    const plan = await planFor(q, uid)
    requireThat(
      plan !== 'free' || (!lesson.paid && b.kind !== 'review'),
      'Plus required.',
    )
    let items
    if (b.kind === 'assessment') {
      const rows = await q(
        'select e.id,e.data,e.lesson ' +
          join +
          'join exercises e on e.lesson=l.id where c.id=$1 and lv.cefr=$2 and ($3 or not coalesce(l.paid_override,un.paid)) order by se.position,un.position,l.position,e.position',
        [lesson.course, lesson.cefr, plan !== 'free'],
      )
      const groups = new Map<string, any[]>()
      for (const row of rows)
        groups.set(row.lesson, [
          ...(groups.get(row.lesson) || []),
          { ...row, kind: row.data.kind, script: row.data.script },
        ])
      items = assess([...groups.values()])
      requireThat(
        rows[0]?.lesson === b.lesson &&
          items.length === b.answers.length &&
          items.every((item, i) => item.id === b.answers[i].id),
        'Reopen this level check.',
        409,
      )
    } else
      items = await q('select * from exercises where lesson=$1', [b.lesson])
    const selected = b.answers.map((a) => items.find((x) => x.id === a.id))
    requireThat(
      new Set(b.answers.map((a) => a.id)).size === b.answers.length &&
        selected.every(Boolean) &&
        (b.kind !== 'lesson' || selected.length === items.length),
      'Check your submission.',
      400,
    )
    const results = selected.map(
      (e, i) =>
        grade(
          b.kind === 'speech'
            ? { ...e.data, accept: [e.data.target], options: [], kind: 'speak' }
            : e.data,
          b.answers[i].value,
        ).ok,
    )
    const score = results.filter(Boolean).length
    const fixed = b.corrections || []
    if (b.kind === 'lesson') {
      const [old] = await q(
        'select payload from lesson_drafts where lesson=$1',
        [b.lesson],
      )
      if (old?.payload.version === b.version) {
        const d = old.payload as Draft
        requireThat(
          d.id === b.id &&
            d.answers.every(
              (a, i) =>
                b.answers[i]?.id === a.id && b.answers[i].value === a.value,
            ),
          'Resume your saved lesson before finishing.',
          409,
        )
      }
      requireThat(
        fixed.length === results.length - score &&
          selected.every((e, i) => {
            const correction = fixed.find((x) => x.id === e.id)
            return (
              results[i] || (correction && grade(e.data, correction.value).ok)
            )
          }),
        'Correct each missed exercise before completing the lesson.',
        409,
      )
      await q('delete from lesson_drafts where lesson=$1', [b.lesson])
    } else requireThat(!fixed.length, 'Unexpected correction.', 400)
    const repeat = await q(
      "select 1 from runs where lesson=$1 and kind=$2 and ($2='lesson' or created>=current_date) limit 1",
      [b.lesson, b.kind],
    )
    const xp = points(b.kind, score, results.length, !!repeat.length)
    const [run] = await q(
      'insert into runs(user_id,id,lesson,score,total,xp,kind,duration_seconds,corrected) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *',
      [
        uid,
        b.id,
        b.lesson,
        score,
        results.length,
        xp,
        b.kind,
        b.seconds ?? b.answers.reduce((n, a) => n + a.seconds, 0),
        fixed.length,
      ],
    )
    for (const [i, a] of b.answers.entries()) {
      await q(
        'insert into attempts(user_id,run,exercise,correct,seconds,answer,correction,retries) values($1,$2,$3,$4,$5,$6,$7,$8)',
        [
          uid,
          b.id,
          a.id,
          results[i],
          a.seconds,
          a.value,
          fixed.find((x) => x.id === a.id)?.value ?? null,
          results[i] ? 0 : b.retries?.[a.id] || 1,
        ],
      )
      const [m] = await q('select level from mastery where exercise=$1', [a.id])
      const next = schedule(m?.level || 0, results[i], a.seconds)
      await q(
        "insert into mastery values($1,$2,$3,now()+$4::int*interval '1 minute',$5) on conflict(user_id,exercise) do update set level=excluded.level,due=excluded.due,misses=mastery.misses+excluded.misses",
        [uid, a.id, next.level, next.minutes, results[i] ? 0 : 1],
      )
    }
    if (xp && b.kind === 'lesson')
      await q('insert into notices(user_id,message) values ($1,$2)', [
        uid,
        lesson.title + ' completed • +' + xp + ' XP',
      ])
    const [{ value }] = await q(
      "select value from settings where key='platform'",
    )
    const [{ n }] = await q(
      "select count(*)::int n from runs where kind='lesson'",
    )
    return {
      ...run,
      ad:
        plan === 'free' &&
        value.ads &&
        b.kind === 'lesson' &&
        n % value.frequency === 0,
    }
  }, u.id)
}
export async function personal(u: User) {
  return tx(async (q) => {
    const out: Record<string, any> = { email: u.email, verified: u.verified }
    for (const t of [
      'profiles',
      'enrollments',
      'runs',
      'attempts',
      'lesson_drafts',
      'mastery',
      'subscriptions',
      'payments',
      'notices',
      'reports',
      'usage',
      'identities',
    ])
      out[t] = await q('select * from ' + t)
    return out
  }, u.id)
}

import { providers } from './oidc.ts'
