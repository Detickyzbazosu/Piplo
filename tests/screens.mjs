import { chromium } from '@playwright/test'
const b = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
})
try {
  const page = await b.newPage()
  page.on('pageerror', console.error)
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  for (const width of [1440, 390, 820]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 930 })
    await page.goto(process.env.APP_URL || 'http://127.0.0.1:4180/')
    await page.waitForTimeout(1200)
    await page.screenshot({ path: 'test-results/screens/screen' + width + '.png' })
  }
} finally {
  await b.close()
}
