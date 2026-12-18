import { test, expect } from '@playwright/test'
test('switch course, check paid restrictions and return to Spanish', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('.course > button').click()
  await page.getByText('French', { exact: true }).click()
  await expect(page.locator('.hero')).toContainText('Say hello')
  await expect(page.locator('.region')).toHaveCount(4)
  await expect(page.locator('[data-lesson="fru2l1"]')).not.toContainText('Plus')
  await expect(page.locator('[data-lesson="frpathA2u1l1"]')).not.toContainText(
    'Plus',
  )
  await page.locator('[data-lesson="frpathA2u1l2"]').click()
  await expect(page.getByText('Choose Plus')).toBeVisible()
  await page.locator('.course > button').click()
  await page.getByText('Spanish', { exact: true }).click()
  await expect(page.locator('.hero')).toContainText('Greetings')
})
test('German B2 preview, transcript and graded level check at phone width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 820 })
  await page.goto('/')
  await page.locator('.course > button').click()
  await page.getByText('German', { exact: true }).click()
  await expect(page.locator('.course > button')).toContainText('German')
  await page.locator('[data-lesson="depathB2u1l1"]').click()
  await page.getByText('Study dialogue & grammar').click()
  await page.getByText('Conversation transcript').click()
  await expect(page.locator('.turn')).toHaveCount(2)
  await expect(page.locator('.turn').first()).toContainText('Lesesaal')
  await expect(
    page.getByRole('button', { name: 'Slow', exact: true }),
  ).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360)
  await page.getByLabel('Exit').click()
  await page.getByText('Save and pause', { exact: true }).click()
  await page.getByRole('button', { name: /A1 progress check/ }).click()
  await expect(page.locator('.player')).toContainText('1 / 12')
})
test('library, practice, goals and device settings', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await page.getByRole('searchbox').fill('Hola')
  await expect(page.getByText('Hello', { exact: true })).toBeVisible()
  await page.getByText('Grammar & dialogues').click()
  await expect(page.getByText(/silent/).first()).toBeVisible()
  await page.getByText('Flashcards', { exact: true }).click()
  await page.getByText('Phrase · Tap to flip').click()
  await expect(page.getByText('Hello', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await page.getByText('Speaking practice').click()
  await page.getByPlaceholder('Type your answer').fill('Hola')
  await page.getByText('Check answer').click()
  await expect(page.getByText('Nicely done!')).toBeVisible()
  await page.getByLabel('Exit').click()
  await page.getByText('Leave', { exact: true }).click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Theme').selectOption('dark')
  await page.getByText('Save', { exact: true }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByText('Learning goals', { exact: true }).click()
  await page.getByLabel('Daily goal').selectOption('50')
  await page.getByText('Save', { exact: true }).click()
  await expect(page.locator('.goalbody')).toContainText('50 XP')
})
