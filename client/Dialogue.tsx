import { useState } from 'react'
import { Words } from './Words'
import { Speak, Recorder } from './Speech'
import { useApp } from './core'
import type { Lesson } from '../shared/model'
export function Dialogue({ lesson: l }: { lesson: Lesson }) {
  const { s, go } = useApp()
  const [role, set] = useState(0),
    [answer, write] = useState('')
  const lines = l.context
    .split(/(?:^|\s)—\s*/u)
    .map((x) => x.trim())
    .filter(Boolean)
  return (
    <div className="stack dialogue">
      <Speak text={l.context} full />
      <details open={s.profile.prefs.mute || undefined}>
        <summary>Conversation transcript</summary>
        {lines.map((part, i) => (
          <div className="turn" key={i}>
            <b>{i % 2 ? 'B' : 'A'}</b>
            <div className="grow">
              <Words
                text={part}
                meaning={l.words.find((w) => w[0] === part)?.[1]}
              />
              <small>{l.words.find((w) => w[0] === part)?.[1]}</small>
            </div>
            <Speak text={part} role={i % 2} />
          </div>
        ))}
      </details>
      <p>
        <Words text={l.note} smart />
      </p>
      {l.task && (
        <details>
          <summary>Independent writing & speaking</summary>
          <p>{l.task}</p>
          <textarea
            value={answer}
            maxLength={1800}
            placeholder="Write a draft here. It stays in this screen."
            onChange={(e) => write(e.target.value)}
          />
          <small>
            {answer.trim().split(/\s+/).filter(Boolean).length} words · Check
            for a clear claim, supporting detail and an appropriate register.
            This task is ungraded.
          </small>
          <button
            type="button"
            className="link"
            onClick={() => {
              if (s.plan !== 'premium') return go('plans')
              sessionStorage.setItem('writingLevel', l.cefr)
              sessionStorage.setItem('writing', answer)
              go('tutor')
            }}
          >
            {s.plan === 'premium'
              ? 'Open draft in tutor'
              : 'Explore Premium writing feedback'}
          </button>
        </details>
      )}
      {lines.length > 1 && (
        <details>
          <summary>Practise a role</summary>
          {s.plan === 'premium' ? (
            <div className="stack">
              <div className="row">
                {['Speaker A', 'Speaker B'].map((x, i) => (
                  <button
                    type="button"
                    key={i}
                    className={'secondary ' + (role === i ? 'selected' : '')}
                    onClick={() => set(i)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {lines.map((part, i) =>
                role === i % 2 ? (
                  <div key={i} className="feedback">
                    <b>Your turn</b>
                    <details>
                      <summary>
                        {l.words.find((w) => w[0] === part)?.[1] ||
                          'Reveal line'}
                      </summary>
                      <Words text={part} />
                      <Speak text={part} role={role} />
                    </details>
                  </div>
                ) : (
                  <div key={i} className="row">
                    <Speak text={part} role={i % 2} />
                    <Words text={part} />
                  </div>
                ),
              )}
              <Recorder prompt={l.title} />
            </div>
          ) : (
            <button type="button" className="link" onClick={() => go('plans')}>
              View Premium role-play practice
            </button>
          )}
        </details>
      )}
    </div>
  )
}
