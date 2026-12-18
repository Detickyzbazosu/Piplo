import { useEffect, useState } from 'react'
import { useApp, api, Page, Select, Field } from './core'
const dump = (x: any) => JSON.stringify(x, null, 2)
const example = {
  cefr: 'A1',
  section: 'Getting started',
  section_no: 1,
  unit: 'First words',
  unit_objective: 'Greet someone informally',
  objective: 'Recognise a greeting',
  unit_no: 1,
  lesson_no: 1,
  paid: false,
  title: 'Hello',
  note: 'Replace with an instructor note.',
  words: [['Hola', 'Hello']],
  context: '¡Hola! ¿Cómo estás?',
  questions: [
    {
      kind: 'choice',
      prompt: 'What does this mean?',
      target: 'Hola',
      options: ['Hello', 'Goodbye'],
      accept: ['Hello', 'Hi'],
      explain: 'Hola is a greeting.',
    },
  ],
}
function Edit({ title, item, save, generate }: any) {
  const [value, set] = useState(dump(item)),
    [brief, write] = useState('')
  useEffect(() => set(dump(item)), [item])
  return (
    <div className="card stack">
      <h3>{title}</h3>
      {generate && (
        <>
          <Field
            label="Draft prompt · current study language"
            value={brief}
            onChange={(e: any) => write(e.target.value)}
          />
          <button
            className="secondary"
            disabled={!brief}
            onClick={async () => {
              const { text } = await api('tutor', {
                mode: 'Draft lesson',
                history: [{ role: 'user', content: brief }],
              })
              set(dump({ ...JSON.parse(value), ...JSON.parse(text) }))
            }}
          >
            Generate draft for review
          </button>
        </>
      )}
      <textarea
        className="editor"
        spellCheck="false"
        aria-label={title}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <button className="primary" onClick={async () => save(JSON.parse(value))}>
        Save {title}
      </button>
    </div>
  )
}
export function Admin() {
  const { s, reload, toast, go } = useApp()
  const [data, set] = useState<any>(),
    [feedback, comment] = useState(''),
    [tab, pick] = useState(''),
    [id, focus] = useState(''),
    [lid, choose] = useState(''),
    [lang, language] = useState('')
  async function load() {
    const res = await api('admin', { action: 'view' })
    set(res)
  }
  useEffect(() => {
    if (s.role) load()
  }, [])
  if (!s.role)
    return (
      <Page title="Staff sign-in" sub="A verified staff account is required.">
        <button className="primary" onClick={() => go('login')}>
          Sign in
        </button>
      </Page>
    )
  if (!data) return <Page title="Loading workspace…" />
  const tabs = [
    'courses',
    'languages',
    'plans',
    'platform',
    'audio',
    'reports',
    'users',
    'analytics',
    'audit',
    'errors',
  ].filter((t) => data[t])
  const page = tab || tabs[0],
    course = data.courses?.find((x: any) => x.id === id) || data.courses?.[0]
  const lessons = data.tree?.filter((x: any) => x.course === course?.id)
  const current = lessons?.find((x: any) => x.id === lid)
  const canEdit = ['admin', 'editor', 'teacher'].includes(s.role),
    admin = s.role === 'admin',
    review = admin || s.role === 'reviewer'
  async function save(action: string, value: any) {
    await api('admin', { action, value, version: course?.version })
    await load()
    await reload()
    toast('Saved to the audit log')
  }
  const change = (x: string) => (
    <button key={x} className="secondary" onClick={() => save(x, course.id)}>
      {x}
    </button>
  )
  return (
    <Page
      title="Staff workspace"
      sub={s.role + ' · Access is checked for each request.'}
    >
      <div className="row wrap">
        {tabs.map((t) => (
          <button
            key={t}
            className={'secondary ' + (page === t ? 'selected' : '')}
            onClick={() => pick(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {page === 'courses' && (
        <>
          {course && (
            <>
              <Select
                label="Course"
                value={course.id}
                options={data.courses.map((x: any) => [
                  x.id,
                  x.title + ' · ' + x.status,
                ])}
                onChange={(e: any) => {
                  focus(e.target.value)
                  choose('')
                  comment('')
                }}
              />
              <div className="row wrap">
                <b>
                  Version {course.version} · {course.status}
                </b>
                {canEdit &&
                  ['draft', 'rejected'].includes(course.status) &&
                  change('submit')}
                {review &&
                  course.status === 'pending' &&
                  ['approve', 'reject'].map(change)}
                {admin && course.status === 'approved' && change('publish')}
                {admin &&
                  ['published', 'approved', 'pending'].includes(
                    course.status,
                  ) &&
                  change('unpublish')}
              </div>
              <Select
                label="Translation and exercise review"
                value={lid}
                options={[
                  ['', canEdit ? 'Import a lesson' : 'Select a lesson'],
                  ...lessons.map((x: any) => [
                    x.id,
                    (x.verdict || 'draft') +
                      ' · ' +
                      x.cefr +
                      ' · ' +
                      x.unit +
                      ' / ' +
                      x.title,
                  ]),
                ]}
                onChange={(e: any) => {
                  choose(e.target.value)
                  comment('')
                }}
              />
              {current && (
                <section className="card stack">
                  <h3>
                    {current.unit} · {current.verdict || 'draft'}
                  </h3>
                  <span>{current.unit_objective}</span>
                  {current.feedback && <p>{current.feedback}</p>}
                  {admin && (
                    <Select
                      label="Lesson access"
                      value={
                        current.paid_override == null
                          ? 'default'
                          : current.paid_override
                            ? 'paid'
                            : 'free'
                      }
                      options={[
                        [
                          'default',
                          'Unit default · ' + (current.paid ? 'Plus' : 'Free'),
                        ],
                        ['free', 'Free'],
                        ['paid', 'Plus and Premium'],
                      ]}
                      onChange={(e: any) =>
                        save('access', {
                          id: lid,
                          paid:
                            e.target.value === 'default'
                              ? null
                              : e.target.value === 'paid',
                        })
                      }
                    />
                  )}
                  {review && course.status === 'pending' && (
                    <>
                      <p>
                        Review every lesson in this unit. Check regional usage,
                        translations, alternatives, grammar, cultural context,
                        audio, assessment and level progression.
                      </p>
                      <textarea
                        aria-label="Unit review notes"
                        placeholder="Evidence and corrections"
                        value={feedback}
                        onChange={(e) => comment(e.target.value)}
                        maxLength={1800}
                      />
                      <div className="row wrap">
                        {['approved', 'changes'].map((verdict) => (
                          <button
                            key={verdict}
                            className="secondary"
                            disabled={feedback.trim().length < 10}
                            onClick={async () => {
                              await save('unitReview', {
                                id: lid,
                                verdict,
                                feedback,
                              })
                              comment('')
                            }}
                          >
                            {verdict === 'approved'
                              ? 'Approve unit'
                              : 'Request changes'}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              )}
              {canEdit && ['draft', 'rejected'].includes(course.status) ? (
                <>
                  <small>
                    Paste lesson JSON or edit the selected record. Reusing the
                    same section and unit numbers updates their names and access
                    for all lessons. For a new lesson choose an unused lesson
                    number.
                  </small>
                  <Edit
                    key={course.id + lid}
                    title="lesson"
                    item={
                      lessons.find((x: any) => x.id === lid) || {
                        course: course.id,
                        ...example,
                      }
                    }
                    save={(v: any) => save('lesson', v)}
                    generate={s.ai}
                  />
                </>
              ) : (
                <pre className="card">
                  {dump(lessons.find((x: any) => x.id === lid) || lessons)}
                </pre>
              )}
            </>
          )}
          {canEdit && (
            <Edit
              title="new course"
              item={{ title: '', source: 'en', target: 'de', sample: true }}
              save={(v: any) => save('create', v)}
            />
          )}
        </>
      )}
      {page === 'audio' && admin && (
        <>
          <section className="card stack">
            <h3>Speech generation today</h3>
            <span>
              {data.audioUsage.ready} ready · {data.audioUsage.failed} failed ·{' '}
              {data.audioUsage.chars} characters · {data.audioUsage.cost}{' '}
              estimated micro-units
            </span>
            <small>
              One million micro-units equal one billing currency unit. Zero
              blocks paid generation. Cloud rendering also requires separate
              operator approval.
            </small>
          </section>
          <Edit
            title="audio budget"
            item={data.audio}
            save={(v: any) => save('audio', v)}
          />
        </>
      )}
      {page === 'languages' && (
        <>
          <Select
            label="Language"
            value={lang}
            onChange={(e: any) => language(e.target.value)}
            options={[
              ['', 'Add language'],
              ...data.languages.map((x: any) => [x.code, x.name]),
            ]}
          />
          {admin ? (
            <Edit
              title="language"
              item={
                data.languages.find((x: any) => x.code === lang) || {
                  code: '',
                  name: '',
                  locale: '',
                  flag: '',
                  active: true,
                }
              }
              save={(v: any) => save('language', v)}
            />
          ) : (
            <pre>{dump(data.languages)}</pre>
          )}
        </>
      )}
      {page === 'plans' && (
        <>
          <p>
            Prices use minor currency units. Discounts are percentages. Quotas
            count messages per day. Plan IDs control access.
          </p>
          {data.plans.map((p: any) => (
            <Edit
              key={p.id}
              title={p.name}
              item={p}
              save={(v: any) => save('plan', v)}
            />
          ))}
        </>
      )}
      {page === 'platform' && (
        <Edit
          title="platform"
          item={data.platform}
          save={(v: any) => save('platform', v)}
        />
      )}
      {page === 'users' &&
        data.users.map((x: any) => (
          <div key={x.id} className="card row wrap split">
            <span>
              {x.email} · {x.role || 'learner'}
            </span>
            {x.id !== s.profile.user_id && (
              <button
                className="link"
                onClick={() =>
                  save('disable', { id: x.id, disabled: !x.disabled })
                }
              >
                {x.disabled ? 'Enable' : 'Suspend'}
              </button>
            )}
          </div>
        ))}
      {page === 'reports' &&
        (data.reports.length ? (
          data.reports.map((x: any) => (
            <div key={x.id} className="card stack">
              {x.message}
              {x.closed ? (
                <small>Closed</small>
              ) : (
                <button className="link" onClick={() => save('resolve', x.id)}>
                  Resolve
                </button>
              )}
            </div>
          ))
        ) : (
          <p>No reports yet.</p>
        ))}
      {['analytics', 'audit', 'errors'].includes(page) && (
        <pre className="card">{dump(data[page])}</pre>
      )}
    </Page>
  )
}
