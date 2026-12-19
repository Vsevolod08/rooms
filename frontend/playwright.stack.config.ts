import { defineConfig } from '@playwright/test'
import base from './playwright.config'

// Тот же набор настроек, но без webServer: стенд уже поднят через docker compose
export default defineConfig({
  ...base,
  testDir: './e2e/stack',
  webServer: undefined,
  use: {
    ...base.use,
    baseURL: process.env.STACK_URL ?? 'http://localhost',
  },
})
