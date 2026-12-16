import { defineConfig } from '@playwright/test'

// The test gets its own database and its own ports. So it never changes the demo data,
// and it can run while "npm run dev" is open. It uses the finished build of the client.
const SERVER_PORT = '3101'
const CLIENT_PORT = '5183'
const CLIENT_URL = `http://localhost:${CLIENT_PORT}`

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 }, // the chat asks for new messages every 5 seconds
  reporter: [['list', { printSteps: true }]], // shows every step of the story
  use: {
    baseURL: CLIENT_URL,
    channel: process.platform === 'win32' ? 'msedge' : 'chrome', // already installed, nothing to download
    screenshot: 'only-on-failure', // saved in test-results/
  },
  webServer: [
    {
      command: 'npm run db:reset && npm run start -w server',
      url: `http://localhost:${SERVER_PORT}/api/health`,
      env: { DB_PATH: './data/e2e.db', PORT: SERVER_PORT },
      reuseExistingServer: false,
    },
    {
      command: `npm run build && npm run preview -w client -- --port ${CLIENT_PORT} --strictPort`,
      url: CLIENT_URL,
      env: { PORT: SERVER_PORT },
      reuseExistingServer: false,
    },
  ],
})
