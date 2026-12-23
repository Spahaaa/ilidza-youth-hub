import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { expect, test as base } from '@playwright/test'
import type { BrowserContext, Page } from '@playwright/test'
import { createApp } from '../server/src/app.js'
import { openDb } from '../server/src/db/connection.js'
import { DEMO_PASSWORD, seed } from '../server/src/db/seed.js'

const dist = fileURLToPath(new URL('../client/dist', import.meta.url))

export const test = base.extend<{ newPage: (account?: string) => Promise<Page> }>({
  // Every scenario runs the real API with a fresh database and serves the built client
  // on the same loopback origin. No development database or fixed test port is used.
  baseURL: async ({}, use) => {
    const db = openDb(':memory:')
    try {
      seed(db)
      const app = createApp({ db, sessionSecret: 'browser-test-session' })
      app.use(express.static(dist))
      app.get(/.*/, (_req, res) => res.sendFile('index.html', { root: dist }))
      const server = app.listen(0, '127.0.0.1')
      try {
        await once(server, 'listening')
        const address = server.address()
        if (!address || typeof address === 'string') throw new Error('Test server has no TCP port')
        await use(`http://127.0.0.1:${address.port}`)
      } finally {
        await new Promise<void>((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        )
      }
    } finally {
      db.close()
    }
  },

  newPage: async ({ browser, baseURL }, use) => {
    const contexts: BrowserContext[] = []
    const errors: string[] = []
    try {
      await use(async (account) => {
        const context = await browser.newContext({ baseURL })
        contexts.push(context)
        const page = await context.newPage()
        page.on('pageerror', (error) => errors.push(error.message))
        page.on('response', (response) => {
          if (response.status() >= 500) errors.push(`${response.status()} ${response.url()}`)
        })
        page.on('requestfailed', (request) => {
          const reason = request.failure()?.errorText
          // Navigation and the network test deliberately cancel some requests.
          if (reason !== 'net::ERR_ABORTED' && new URL(request.url()).origin === baseURL) {
            errors.push(`${reason} ${request.url()}`)
          }
        })
        if (account) {
          await page.goto('/login')
          await page.getByLabel('Email').fill(`${account}@demo.test`)
          await page.getByLabel('Password').fill(DEMO_PASSWORD)
          await page.locator('form').getByRole('button', { name: 'Log in' }).click()
          await expect(page).toHaveURL('/')
        }
        return page
      })
    } finally {
      for (const context of contexts) await context.close()
      expect(errors, 'Unexpected browser errors or failed application requests').toEqual([])
    }
  },
})

export async function impact(page: Page, label: string): Promise<number> {
  await page.goto('/impact')
  const card = page.locator('[data-slot=card]').filter({ hasText: label })
  return Number(await card.locator('.sr-only').innerText())
}
