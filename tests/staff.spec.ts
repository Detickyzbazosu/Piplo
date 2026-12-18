import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
test('staff login, lesson import form and audit log', async ({ page }) => {
  await page.goto('/admin')
  await expect(page.getByText('Staff sign-in')).toBeVisible()
  await page.getByText('Sign in', { exact: true }).click()
  await page.getByLabel('Email', { exact: true }).fill('staff@example.com')
  await page
    .getByLabel(/Password ·/)
    .fill(readFileSync('.data-test/fixture', 'utf8'))
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.getByRole('button', { name: 'Admin', exact: true }).click()
  await expect(page.getByText('Staff workspace')).toBeVisible()
  await page
    .getByRole('combobox', { name: 'Course', exact: true })
    .selectOption('es')
  await page
    .getByLabel('Translation and exercise review')
    .selectOption('esu1l1')
  await expect(page.locator('.editor').first()).toHaveValue(/Greetings/)
  await page.getByRole('button', { name: 'platform', exact: true }).click()
  const editor = page.locator('.editor')
  const platform = JSON.parse(await editor.inputValue())
  await editor.fill(
    JSON.stringify({ ...platform, announcement: 'New course review' }),
  )
  await page.getByText('Save platform').click()
  await expect(page.getByText('Saved to the audit log')).toBeVisible()
  await page.getByRole('button', { name: 'audit', exact: true }).click()
  await expect(page.locator('pre')).toContainText('platform')
})
