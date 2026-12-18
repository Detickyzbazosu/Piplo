import { test, expect, type Page } from '@playwright/test'
async function lesson(page: Page) {
  const click = async (name: string) =>
    page.getByRole('button', { name, exact: true }).click()
  await click('Start lesson')
  await page.locator('.options button').filter({ hasText: 'Hello' }).click()
  await click('Check answer')
  await expect(page.getByText('Nicely done!')).toBeVisible()
  await click('Continue')
  await page.getByText('Show transcript').click()
  await page
    .locator('.options button')
    .filter({ hasText: 'Good morning' })
    .click()
  await click('Check answer')
  await click('Continue')
  await click('Hasta')
  await click('luego')
  await click('Check answer')
  await click('Continue')
  await page.locator('.options button').filter({ hasText: 'noches' }).click()
  await click('Check answer')
  await click('Continue')
  await page.locator('.options button').filter({ hasText: 'Hola' }).click()
  await click('Check answer')
  await click('Continue')
  await page
    .locator('.options button')
    .filter({ hasText: 'Hasta luego' })
    .click()
  await click('Check answer')
  for (const answer of ['Buenas noches', 'Buenos días', 'Hasta luego']) {
    await click('Continue')
    await page.getByLabel('Your answer', { exact: true }).fill(answer)
    await click('Check answer')
  }
  await click('Continue')
  for (const answer of ['Good night', 'Good morning', 'Hello'])
    await click(answer)
  await click('Check answer')
  await click('Finish')
  await expect(page.getByText('10 / 10', { exact: true })).toBeVisible()
}
for (const width of [1440, 1024, 820, 390, 350])
  test('responsive learning at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByText('Start lesson')).toBeVisible()
    const hero = (await page.locator('.hero').boundingBox())!,
      goal = (await page.locator('.goal').boundingBox())!
    expect(
      hero.x + hero.width <= goal.x || hero.y + hero.height <= goal.y,
    ).toBe(true)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    if ([390, 1440].includes(width)) {
      await lesson(page)
      await expect(page.getByText('+20 XP')).toBeVisible()
      await page.reload()
      await expect(page.locator('.hero h1')).toHaveText('Introducing yourself')
    }
  })
test('guest upgrade retains study, sign out and return', async ({ page }) => {
  await page.goto('/#register')
  await page.getByLabel('Display name').fill('Nia')
  await page.getByLabel('Email', { exact: true }).fill('nia@example.com')
  await page.getByLabel(/Password ·/).fill('passphrase for testing')
  await page
    .getByRole('button', { name: 'Create account', exact: true })
    .click()
  await page.getByText('Save and continue').click()
  await page.getByText('Start from the beginning').click()
  await expect(page.getByText('Start lesson')).toBeVisible()
  await page.getByLabel('Account', { exact: true }).click()
  await page.getByText('Sign out').click()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.getByLabel('Email', { exact: true }).fill('nia@example.com')
  await page.getByLabel(/Password ·/).fill('passphrase for testing')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByText('Start lesson')).toBeVisible()
})
test('Plus checkout, encrypted offline replay and cancellation', async ({
  page,
  context,
}) => {
  await page.goto('/#plans')
  await page.getByText('Choose Plus').click()
  await page.getByText('Confirm test subscription').click()
  await expect(page.getByText('Cancel test plan now')).toBeVisible()
  await page.getByText('Settings', { exact: true }).first().click()
  await page.getByText('Download current course').click()
  await expect(page.getByText('Remove download')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.goto('/')
  await expect(page.getByText('Start lesson')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText(/Offline ·/)).toBeVisible()
  await lesson(page)
  await expect(page.getByText('Saved for sync')).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByText('Offline lessons synced.')).toBeVisible()
  await page.getByText('Done', { exact: true }).click()
  await expect(page.getByText('20 XP', { exact: true })).toBeVisible()
  await page.goto('/#plans')
  await page.getByText('Cancel test plan now').click()
  await expect(page.getByText('Choose Plus')).toBeVisible()
})
