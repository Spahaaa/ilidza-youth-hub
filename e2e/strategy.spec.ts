import { expect } from '@playwright/test'
import { test } from './fixtures'

test('Strategy filters and sources keep sample progress out of official Impact totals', async ({ newPage }) => {
  const page = await newPage()
  await page.goto('/strategy')
  await expect(page.getByText('6 official measures tracked so far')).toBeVisible()
  const official = page.locator('main article').filter({ hasText: '1.2.1' })
  const sample = page.locator('main article').filter({ hasText: 'SAMPLE-2' })
  await expect(official.getByText('Planned', { exact: true })).toBeVisible()
  await expect(official.getByRole('link', { name: /Source/ })).toHaveAttribute('href', /^https:\/\/opcinailidza\.ba\/.+\.pdf$/)
  await expect(sample.getByText('Sample data', { exact: true })).toBeVisible()
  await expect(sample.getByRole('link', { name: /Source/ })).toHaveAttribute('href', 'https://example.org/sample-measure')

  await page.getByRole('searchbox', { name: 'Search' }).fill('sports sessions')
  await expect(page.locator('main article')).toHaveCount(1)
  await expect(sample).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search' }).clear()
  await page.getByRole('combobox', { name: 'Status' }).click()
  await page.getByRole('option', { name: 'Not verified', exact: true }).click()
  await expect(page.locator('main article')).toHaveCount(1)
  await expect(page.locator('main article')).toContainText('2.3.1')

  await page.goto('/impact')
  await expect(page.getByText(/calculated live.*test data/i)).toBeVisible()
  const chart = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Official strategy measures by status' }),
  }).last()
  await expect(chart).toContainText('Without 2 invented samples.')
  for (const [status, total] of [['Planned', '5'], ['In progress', '0'], ['Implemented', '0']]) {
    const term = chart.getByText(status, { exact: true })
    await expect(term.locator('xpath=following-sibling::dd')).toHaveText(total)
  }
})

test('a Strategy edit requires an administrator and progress requires a verification date', async ({ newPage }) => {
  const member = await newPage('amina')
  const admin = await newPage('admin')
  await member.goto('/admin?tab=strategy')
  await expect(member.getByText('Only administrators can see it.')).toBeVisible()

  const adminChunk = '**/assets/AdminPage-*.js'
  let resumeChunk!: () => void
  const pendingChunk = new Promise<void>((resolve) => { resumeChunk = resolve })
  await admin.route(adminChunk, async (route) => {
    await pendingChunk
    await route.continue()
  })
  try {
    const requested = admin.waitForRequest(adminChunk)
    await admin.goto('/admin?tab=strategy')
    await requested
    await expect(admin.getByRole('main').getByRole('status')).toContainText('Loading')
  } finally {
    resumeChunk()
  }
  await expect(admin.getByRole('heading', { name: 'Admin panel' })).toBeVisible()
  await admin.getByRole('button', { name: 'Edit: 1.2.1', exact: true }).click()
  const dialog = admin.getByRole('dialog')
  await dialog.getByRole('combobox', { name: 'Status' }).click()
  await admin.getByRole('option', { name: 'In progress', exact: true }).click()
  await dialog.getByLabel('Link to the source').clear()
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog.getByLabel('Link to the source')).toHaveAttribute('aria-invalid', 'true')
  await dialog.getByLabel('Link to the source').fill('https://example.org/classroom-fixture')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog.getByLabel('Checked on (required)', { exact: true })).toHaveAttribute('aria-invalid', 'true')
  await admin.keyboard.press('Escape')
  await expect(admin.getByRole('row').filter({ hasText: '1.2.1' })).toContainText('Planned')
})
