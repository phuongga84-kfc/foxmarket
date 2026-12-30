import { defineConfig } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('.local', { recursive: true })
writeFileSync('.local/test-time', '0')
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 140000,
  expect: { timeout: 15000 },
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4191',
    actionTimeout: 20000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npx tsx tools/local.ts --test',
    url: 'http://127.0.0.1:4191/api/health',
    timeout: 120000,
    reuseExistingServer: false,
  },
})
