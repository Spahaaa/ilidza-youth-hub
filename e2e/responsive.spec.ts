import { expect } from '@playwright/test'
import { test } from './fixtures'

test('key public pages, a form and the admin table fit mobile, tablet and desktop', async ({ newPage }) => {
  const page = await newPage('admin')
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/', '/help/new', '/strategy', '/impact', '/admin?tab=users']) {
      await test.step(`${width}px ${path}`, async () => {
        await page.goto(path)
        await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
        await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
        if (path === '/help/new') await expect(page.getByLabel('Title')).toBeVisible()
        if (path.startsWith('/admin')) await expect(page.getByRole('table')).toBeVisible()
        const overflow = await page.evaluate(() => {
          const root = document.documentElement
          return root.scrollWidth - root.clientWidth
        })
        expect(overflow).toBeLessThanOrEqual(0)
      })
    }
  }
})
