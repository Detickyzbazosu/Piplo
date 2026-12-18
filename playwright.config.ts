import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  workers: 1,
  reporter: 'list',
  timeout: 45000,
  use: {
    actionTimeout: 7000,
    baseURL: 'http://127.0.0.1:4198',
    channel: process.env.CHROME_CHANNEL || 'chrome',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node --import tsx tests/webserver.ts',
    url: 'http://127.0.0.1:4198/health',
    timeout: 60000,
    env: {
      NODE_ENV: 'test',
      PORT: '4198',
      HOST: '127.0.0.1',
      PUBLIC_ORIGIN: 'http://127.0.0.1:4198',
      DATA_DIR: 'memory://',
      DATABASE_URL: '',
      STRIPE_SECRET_KEY: '',
      SMTP_URL: '',
      OPENAI_API_KEY: '',
    },
  },
})
