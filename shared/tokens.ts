export const parts = (text: string) =>
  text.split(/([\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*)/gu)
export const wordKey = (value: string) =>
  value.toLowerCase().replaceAll('’', "'").normalize('NFC')
export const wordsIn = (text: string) =>
  parts(text)
    .filter((_, i) => i % 2 === 1)
    .map(wordKey)
