import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  timeout: 60000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4174', reducedMotion: 'reduce', screenshot: 'only-on-failure' },
  globalSetup: './tests/server.js',
})
