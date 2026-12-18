import { useState } from 'react'
import { api, Page, Speak, Select, useApp } from './core'
import { mic } from './Player'
import { Microphone, PaperPlaneTilt } from '@phosphor-icons/react'
const scenes: Record<string, string[][]> = {
  es: [
    [
      '¡Hola! ¿Cómo te llamas?',
      'Me llamo Ana.',
      'Hasta mañana.',
      'Introduce yourself with me llamo.',
    ],
    [
      'Mucho gusto. ¿De dónde eres?',
      'Soy de Lima.',
      'Tengo hambre.',
      'Soy de introduces a place of origin.',
    ],
    [
      '¿Quieres tomar algo?',
      'Un café, por favor.',
      'Me llamo Ana.',
      'Ask for a drink and add por favor.',
    ],
  ],
  fr: [
    [
      'Bonjour, comment ça va ?',
      'Très bien, merci.',
      'Un croissant.',
      'Tell them how you are.',
    ],
    [
      'Comment tu t’appelles ?',
      'Je m’appelle Léa.',
      'À demain.',
      'Use je m’appelle.',
    ],
  ],
  it: [
    [
      'Ciao, come stai?',
      'Bene, grazie.',
      'La piazza.',
      'Say how you are feeling.',
    ],
    ['Come ti chiami?', 'Mi chiamo Luca.', 'A domani.', 'Use mi chiamo.'],
  ],
}
export function Tutor() {
  const { s, go, reload, toast, offline } = useApp()
  const [mode, set] = useState('Explain'),
    [history, messages] = useState<any[]>([]),
    [text, type] = useState(''),
    [busy, wait] = useState(false),
    [turn, next] = useState(0),
    [hint, suggest] = useState('')
  const c = s.courses.find((x) => x.id === s.profile.course),
    scene = scenes[c?.target],
    line = scene?.[turn]
  const quota = s.plans.find((p) => p.id === s.plan).quota
  return (
    <Page
      title="AI Tutor"
      sub={'Practice ' + (c?.name || 'a language') + ' with Pip.'}
    >
      <div className="card stack">
        <div className="row">
          <img alt="" width="44" src="/pip.svg" />
          <h3>Connected tutor</h3>
        </div>
        {!s.ai || offline ? (
          <p>
            {offline
              ? 'Live conversations require internet.'
              : 'AI is offline. This server has no active tutor connection.'}
          </p>
        ) : !s.verified ? (
          <button
            className="secondary"
            onClick={() => go(s.email ? 'profile' : 'register')}
          >
            Verify your account to start
          </button>
        ) : (
          <>
            <Select
              label="Session"
              value={mode}
              onChange={(e: any) => {
                set(e.target.value)
                messages([])
              }}
              options={[
                'Explain',
                'Conversation',
                'Correct writing',
                'Create exercise',
              ]}
            />
            {mode !== 'Explain' && s.plan !== 'premium' ? (
              <button className="secondary" onClick={() => go('plans')}>
                View Premium access
              </button>
            ) : (
              <>
                <small>
                  OpenAI receives recent messages. Avoid personal details. AI
                  can make mistakes. Speech input may use your device provider.
                </small>
                {history.map((m, i) => (
                  <div className={'feedback ' + (i % 2 ? '' : 'human')} key={i}>
                    <b>{m.role === 'user' ? 'You' : 'Pip'}</b>
                    <p>{m.content}</p>
                    {i % 2 === 1 && <Speak text={m.content} />}
                  </div>
                ))}
                <form
                  className="stack"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    wait(true)
                    try {
                      const h = [...history, { role: 'user', content: text }]
                      const data = await api('tutor', {
                        mode,
                        history: h.slice(-7),
                      })
                      messages([
                        ...h,
                        { role: 'assistant', content: data.text },
                      ])
                      type('')
                      await reload()
                    } finally {
                      wait(false)
                    }
                  }}
                >
                  <textarea
                    aria-label="Message"
                    value={text}
                    onChange={(e) => type(e.target.value)}
                    placeholder={
                      mode === 'Conversation'
                        ? 'Let’s practice checking into a hotel.'
                        : 'Ask a language question…'
                    }
                    maxLength={800}
                    required
                  />
                  <div className="row wrap">
                    <button
                      disabled={busy || s.usage >= quota}
                      className="primary"
                    >
                      <PaperPlaneTilt />
                      {busy ? 'Thinking…' : 'Send'}
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => mic(c.locale, type, toast)}
                    >
                      <Microphone />
                      Dictate
                    </button>
                  </div>
                </form>
              </>
            )}
          </>
        )}
        <small>
          {s.usage} of {quota} messages used today · Daily reset at server
          midnight
        </small>
      </div>
      {scene && (
        <div className="card stack">
          <span className="label">Guided practice · No AI</span>
          <h2>Meeting someone new</h2>
          {line ? (
            <>
              <div className="row">
                <Speak text={line[0]} />
                {line[0]}
              </div>
              {[1, 2]
                .sort((a, b) => (turn % 2 ? a - b : b - a))
                .map((i) => (
                  <button
                    className="secondary"
                    key={i}
                    onClick={() => {
                      if (i === 1) {
                        next(turn + 1)
                        suggest('')
                      } else suggest(line[3])
                    }}
                  >
                    {line[i]}
                  </button>
                ))}
              {hint && <p>{hint}</p>}
            </>
          ) : (
            <>
              <p>Conversation complete!</p>
              <button className="link" onClick={() => next(0)}>
                Try again
              </button>
            </>
          )}
        </div>
      )}
    </Page>
  )
}
