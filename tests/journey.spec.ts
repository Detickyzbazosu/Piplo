import { test, expect } from '@playwright/test'
for (const [language, code, word, meaning] of [
  ['Spanish', 'es', 'hola', 'hello'],
  ['Italian', 'it', 'ciao', 'hello'],
  ['German', 'de', 'hallo', 'hello'],
  ['French', 'fr', 'salut', 'hi'],
]) {
  test(
    language + ' pronunciation, replay, sentence and assessment privacy',
    async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 })
      await page.addInitScript(() => {
        const w = window as any
        w.spoken = []
        Object.defineProperty(window, 'speechSynthesis', {
          value: {
            getVoices: () => [],
            cancel: () => {},
            speak: (a: SpeechSynthesisUtterance) => {
              w.spoken.push([a.text, a.lang])
              setTimeout(
                () =>
                  a.onend?.call(a, new Event('end') as SpeechSynthesisEvent),
                100,
              )
            },
          },
        })
      })
      await page.goto('/')
      if (code !== 'es') {
        await page.locator('.course > button').click()
        await page.getByText(language, { exact: true }).click()
      }
      await page.locator('[data-lesson="' + code + 'pathA1u1l1"]').click()
      await page.locator('.prompt .lexeme').first().click()
      await expect(
        page.getByRole('dialog', { name: 'Word meaning' }),
      ).toContainText(meaning)
      await page.getByLabel('Replay word').click()
      await page.keyboard.press('Escape')
      await expect(page.locator('.wordPop')).toHaveCount(0)
      await page.locator('.prompt [aria-label=Listen]').click()
      const spoken = await page.evaluate(() => (window as any).spoken)
      expect(spoken).toHaveLength(3)
      expect(spoken[0][0]).toBe(word)
      expect(spoken[1]).toEqual(spoken[0])
      expect(spoken[2][0]).toContain('?')
      for (const [, locale] of spoken)
        expect(locale).toMatch(new RegExp('^' + code + '-'))
      await page.getByLabel('Exit').click()
      await page.getByText('Save and pause').click()
      await expect(page.locator('[aria-current=step]')).toBeInViewport()
      await page.locator('[data-lesson="' + code + 'pathA1u1l8"]').click()
      await page.locator('.prompt .lexeme').first().click()
      await expect(page.locator('.wordPop')).toHaveCount(0)
      await expect(page.getByText('Study dialogue & grammar')).toHaveCount(0)
    },
  )
}
test('return to an unfinished B2 lesson across the continuous path', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.region')).toHaveCount(4)
  const node = page.locator('[data-lesson="espathB2u1l1"]')
  await node.click()
  await page.getByLabel('Exit').click()
  await page.getByText('Save and pause').click()
  await expect(node).toBeInViewport()
  await page.reload()
  await expect(node).toBeInViewport()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('button', { name: 'Current lesson' }).click()
  await expect(node).toBeInViewport()
  await expect(node).toBeFocused()
})
