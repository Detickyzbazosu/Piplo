import { useEffect, useId, useRef, useState, Fragment } from 'react'
import { createPortal } from 'react-dom'
import { SpeakerHigh, X } from '@phosphor-icons/react'
import { parts, wordKey } from '../shared/tokens'
import { useApp, Speak } from './core'
import { playWord } from './Speech'
const files = import.meta.glob('../content/glossary/*.txt', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>
const glossary = new Map(
  Object.entries(files).map(([path, raw]) => [
    path.split('/').pop()!.slice(0, 2),
    new Map(
      raw
        .trim()
        .split(/\r?\n/)
        .map((line) => line.split('|') as [string, string]),
    ),
  ]),
)
// Longer phrases disambiguate frequent homographs and idiomatic greetings.
const phrases: Record<string, [string, string][]> = {
  es: [
    ['buenos días', 'good morning'],
    ['buenas noches', 'good evening / good night'],
    ['hasta luego', 'see you later'],
    ['me llamo', 'my name is'],
    ['te llamas', 'your name is'],
    ['por favor', 'please'],
    ['me gusta', 'I like'],
    ['hay que', 'one must'],
    ['tengo hambre', 'I’m hungry'],
    ['qué tiempo', 'what is the weather like'],
    ['mañana por la mañana', 'tomorrow morning'],
  ],
  de: [
    ['wie heißt du', 'what’s your name'],
    ['ich heiße', 'my name is'],
    ['es gibt', 'there is / there are'],
    ['guten tag', 'hello'],
    ['gern geschehen', 'you’re welcome'],
    ['wie geht', 'how are things'],
  ],
  fr: [
    ['à demain', 'see you tomorrow'],
    ['je m’appelle', 'my name is'],
    ['il y a', 'there is / there are'],
    ['ça va', 'how are you / I’m fine'],
    ['s’il vous plaît', 'please'],
    ['bien que', 'although'],
  ],
  it: [
    ['a domani', 'see you tomorrow'],
    ['mi chiamo', 'my name is'],
    ['mi piace', 'I like'],
    ['come stai', 'how are you'],
    ['ci sono', 'there are'],
    ['per favore', 'please'],
  ],
}
type Selection = {
  i: number
  word: string
  x: number
  y: number
  below: boolean
  button: HTMLButtonElement
}
export function Words({
  text,
  hide = false,
  meaning,
  smart = false,
}: {
  text: string
  hide?: boolean
  meaning?: string
  smart?: boolean
}) {
  const { s, offline, toast } = useApp()
  const lang =
    s.courses.find((c) => c.id === s.profile.course)?.locale || 'es-ES'
  const locale = lang.slice(0, 2),
    dict = glossary.get(locale)
  const [selected, pick] = useState<Selection>(),
    [playing, mark] = useState<number>()
  const id = useId(),
    popup = useRef<HTMLSpanElement>(null),
    sequence = useRef(0)
  const pieces = parts(text)
  useEffect(() => {
    pick(undefined)
  }, [text, hide])
  useEffect(() => {
    if (!selected) return
    function dismiss(e: Event) {
      if (
        !popup.current?.contains(e.target as Node) &&
        e.target !== selected?.button
      )
        pick(undefined)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        selected?.button.focus()
        pick(undefined)
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', key)
    window.addEventListener('scroll', dismiss, true)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', key)
      window.removeEventListener('scroll', dismiss, true)
    }
  }, [selected])
  function sound(i: number, word: string) {
    const run = ++sequence.current
    mark(i)
    playWord(s, wordKey(word), lang, offline)
      .catch(() =>
        toast('Audio unavailable. Check your ' + lang + ' voice settings.'),
      )
      .finally(() => {
        if (sequence.current === run) mark(undefined)
      })
  }
  function choose(i: number, word: string, button: HTMLButtonElement) {
    const box = button.getBoundingClientRect(),
      below = box.top < 150
    if (!hide)
      pick({
        i,
        word,
        button,
        x: Math.max(
          125,
          Math.min(window.innerWidth - 125, box.left + box.width / 2),
        ),
        y: below ? box.bottom + 8 : box.top - 8,
        below,
      })
    sound(i, word)
  }
  const lookup = (t: string) => dict?.get(wordKey(t))
  const idiom =
    selected &&
    (phrases[locale] || []).find(
      ([phrase]) =>
        wordKey(text).includes(wordKey(phrase)) &&
        wordKey(phrase).split(' ').includes(wordKey(selected.word)),
    )
  return (
    <span className="words" lang={smart ? undefined : lang}>
      {pieces.map((word, i) => {
        if (i % 2 === 0) return word
        if (
          smart &&
          (!lookup(word) ||
            (/^(a|i|in|an|are|is|will|die|me|no|so|on|do|or|the|to|be|a)$/i.test(
              word,
            ) &&
              !lookup(pieces[i - 2] || '') &&
              !lookup(pieces[i + 2] || '')))
        )
          return word
        return (
          <button
            key={i}
            lang={lang}
            type="button"
            className={
              'lexeme ' +
              (playing === i ? 'sounding ' : '') +
              (selected?.i === i ? 'chosen' : '')
            }
            aria-label={'Hear ' + word}
            aria-describedby={selected?.i === i ? id : undefined}
            onClick={(e) => {
              e.stopPropagation()
              choose(i, word, e.currentTarget)
            }}
          >
            {word}
          </button>
        )
      })}
      {selected &&
        !hide &&
        createPortal(
          <span
            id={id}
            role="dialog"
            aria-label="Word meaning"
            className="wordPop"
            ref={popup}
            style={{
              left: selected.x,
              top: selected.y,
              transform:
                'translate(-50%,' + (selected.below ? '0' : '-100%') + ')',
            }}
          >
            <span className="row split">
              <b lang={lang}>{selected.word}</b>
              <button
                type="button"
                className="round soft"
                aria-label="Replay word"
                onClick={() => sound(selected.i, selected.word)}
              >
                <SpeakerHigh />
              </button>
              <button
                type="button"
                className="round"
                aria-label="Close meaning"
                onClick={() => {
                  selected.button.focus()
                  pick(undefined)
                }}
              >
                <X />
              </button>
            </span>
            <span aria-live="polite">
              {lookup(selected.word) ||
                meaning ||
                'Name or term in this sentence'}
            </span>
            {idiom ? (
              <small>
                {idiom[0]} · {idiom[1]}
              </small>
            ) : (
              meaning &&
              meaning !== lookup(selected.word) &&
              meaning.length < 110 && <small>In context · {meaning}</small>
            )}
          </span>,
          document.body,
        )}
    </span>
  )
}
export function Readable({
  text,
  hide = false,
}: {
  text: string
  hide?: boolean
}) {
  return (
    <>
      {text.split('\n').map((line, i) => {
        const quote = line.match(/^(.*?)“(.+)”(.*)$/)
        const content = line.replace(/^—\s*/, '')
        return (
          <Fragment key={i}>
            {i > 0 && <br />}
            {line.startsWith('—') ? (
              <span className="spokenLine">
                <Speak text={content} role={(i + 1) % 2} />
                <Words text={content} hide={hide} />
              </span>
            ) : quote &&
              (/^(Reply|“|Correct|Choose the correction)/.test(line) ||
                line.includes('asks')) ? (
              <>
                {quote[1]}“<Words text={quote[2]} hide={hide} />”{quote[3]}{' '}
                <Speak text={quote[2]} />
              </>
            ) : (
              line
            )}
          </Fragment>
        )
      })}
    </>
  )
}
