import { useEffect, useState } from 'react'
import { useApp } from './core'
import { download, status, forget } from './cache'
export function Downloads() {
  const { s, go, toast, offline } = useApp()
  const [progress, mark] = useState('')
  const [saved, set] = useState<any>()
  useEffect(() => {
    status().then(set)
  }, [])
  return (
    <div className="card stack">
      <h3>Offline lessons</h3>
      <p>
        One course per device. Downloads replace the previous course. Use a
        private device. AI, billing and account changes need a connection.
      </p>
      {saved && (
        <>
          <b>
            {saved.title.toUpperCase()} · {saved.queued} waiting to sync ·{' '}
            {saved.clips} recordings
          </b>
          <button
            className="link"
            onClick={async () => {
              if (saved.queued && !confirm('Discard unsynced sessions?')) return
              await forget()
              set(undefined)
            }}
          >
            Remove download
          </button>
        </>
      )}
      {!offline && (
        <button
          className="secondary"
          disabled={!!progress}
          onClick={async () => {
            if (s.plan === 'free') return go('plans')
            mark('Saving course…')
            try {
              await download(s, (at, total) =>
                mark('Saving audio ' + at + ' / ' + total),
              )
            } finally {
              mark('')
            }
            set(await status())
            toast('Saved on this device.')
          }}
        >
          {progress ||
            (s.plan === 'free' ? 'Explore Plus' : 'Download current course')}
        </button>
      )}
    </div>
  )
}
