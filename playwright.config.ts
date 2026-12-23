import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 }, // the chat asks for new messages every 5 seconds
  reporter: [['list', { printSteps: true }]], // shows every step of the story
  use: {
    channel: process.platform === 'win32' ? 'msedge' : 'chrome', // already installed, nothing to download
    screenshot: 'only-on-failure', // saved in test-results/
  },
})
