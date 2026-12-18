import { fileURLToPath } from 'node:url'
import { Mp3Encoder } from '@breezystack/lamejs'
import { loadTextToSpeech, loadVoiceStyle } from './supertonic.js'
const root = fileURLToPath(new URL('../.data-model/', import.meta.url))
let engine
const voices = new Map()
export async function render(phrase, locale, voice) {
  if (!['F1', 'F2', 'M1', 'M2'].includes(voice))
    throw Error('Unknown stock voice')
  engine ??= await loadTextToSpeech(root + 'onnx')
  if (!voices.has(voice))
    voices.set(
      voice,
      loadVoiceStyle([root + 'voice_styles/' + voice + '.json']),
    )
  const { wav, duration } = await engine.call(
    phrase.replace(/([.!?])\s+/gu, '$1\n\n').replace(/[¿¡]/gu, ''),
    locale.split('-')[0],
    voices.get(voice),
    6,
    1.04,
  )
  const pcm = Int16Array.from(
    wav.slice(0, Math.ceil(duration[0] * engine.sampleRate)),
    (n) => Math.min(1, Math.max(-1, n)) * 32767,
  )
  if (!pcm.some((n) => Math.abs(n) > 1000)) throw Error('Silent segment')
  const encoder = new Mp3Encoder(1, engine.sampleRate, 96)
  const parts = []
  for (let i = 0; i < pcm.length; i += 1152)
    parts.push(Buffer.from(encoder.encodeBuffer(pcm.subarray(i, i + 1152))))
  parts.push(Buffer.from(encoder.flush()))
  return Buffer.concat(parts)
}
