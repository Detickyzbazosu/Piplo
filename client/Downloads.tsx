import { useEffect, useState } from 'react'
import { useApp } from './core'
import { download, status, forget } from './cache'
export function Downloads() {
  const { s, go, toast, offline } = useApp()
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
            {saved.title.toUpperCase()} · {saved.queued} waiting to sync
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
          onClick={async () => {
            if (s.plan === 'free') return go('plans')
            await download(s)
            set(await status())
            toast('Saved on this device.')
          }}
        >
          {s.plan === 'free' ? 'Explore Plus' : 'Download current course'}
        </button>
      )}
    </div>
  )
}
