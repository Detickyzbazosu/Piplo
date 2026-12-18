import fs from 'node:fs'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
const dir = fileURLToPath(new URL('../.data-model/', import.meta.url))
const base = 'https://huggingface.co/Supertone/supertonic-3'
const commit = '3cadd1ee6394adea1bd021217a0e650ede09a323'
const list = await fetch(
  'https://huggingface.co/api/models/Supertone/supertonic-3/revision/' +
    commit +
    '?blobs=true',
).then((r) => r.json())
if (list.sha !== commit) throw Error('Missing model revision')
for (const part of ['onnx', 'voice_styles'])
  fs.mkdirSync(dir + part, { recursive: true })
for (const name of [
  'LICENSE',
  'onnx/tts.json',
  'onnx/unicode_indexer.json',
  ...['M1', 'F1', 'M2', 'F2'].map((v) => 'voice_styles/' + v + '.json'),
  ...['duration_predictor', 'text_encoder', 'vocoder', 'vector_estimator'].map(
    (v) => 'onnx/' + v + '.onnx',
  ),
]) {
  const record = list.siblings.find((x) => x.rfilename === name)
  const path = dir + name
  function valid(file) {
    if (!fs.existsSync(file) || fs.statSync(file).size !== record.size)
      return false
    const bytes = fs.readFileSync(file)
    return record.lfs
      ? createHash('sha256').update(bytes).digest('hex') === record.lfs.sha256
      : createHash('sha1')
          .update('blob ' + bytes.length + '\0')
          .update(bytes)
          .digest('hex') === record.blobId
  }
  if (valid(path)) continue
  const r = await fetch(base + '/resolve/' + commit + '/' + name)
  if (!r.ok) throw Error(name + ' HTTP ' + r.status)
  await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(path + '.part'))
  if (!valid(path + '.part')) throw Error('Integrity check failed: ' + name)
  fs.renameSync(path + '.part', path)
  console.log(name, record.size)
}
