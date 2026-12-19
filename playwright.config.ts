import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:3000'
export default defineConfig({
  testDir: './e2e',
  use: { baseURL },
  webServer: {
    command: 'npm start',
    url: baseURL,
    env: { ESIT_DB_PATH: ':memory:' },
  },
})
