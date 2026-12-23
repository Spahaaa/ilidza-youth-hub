import { expect } from '@playwright/test'
import { test } from './fixtures'

test('registration validates fields, resumes the intended route and supports logout', async ({ newPage }) => {
  const page = await newPage()
  await page.goto('/help/new')
  await expect(page).toHaveURL('/login?next=%2Fhelp%2Fnew')
  await page.getByRole('link', { name: 'Sign up' }).first().click()
  const form = page.locator('form')
  const submit = form.getByRole('button', { name: 'Sign up' })
  await submit.click()
  await expect(form.locator('[aria-invalid=true]')).toHaveCount(3)
  await expect(form.getByLabel('Name')).toBeFocused()

  await form.getByLabel('Name').fill('QA Student')
  await form.getByLabel('Email').fill('qa-student@example.test')
  await form.getByLabel('Password').fill('č'.repeat(36) + 'x')
  await submit.click()
  await expect(form.getByLabel('Password')).toHaveAccessibleDescription(/72 UTF-8 bytes/)
  await expect(form.getByLabel('Password')).toHaveAttribute('aria-invalid', 'true')
  await form.getByLabel('Password').fill('PracticePassword8')
  await submit.click()
  await expect(page).toHaveURL('/help/new')
  await expect(page.getByRole('button', { name: 'Send request' })).toBeVisible()

  await page.goto('/admin')
  await expect(page.getByText('Only administrators can see it.')).toBeVisible()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL('/')
  expect((await page.request.get('/api/auth/me')).status()).toBe(401)
})

test('keyboard navigation and language preference survive a page reload', async ({ newPage }) => {
  const page = await newPage()
  await page.goto('/strategy')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  const menu = page.getByRole('button', { name: 'Open menu' })
  await menu.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await page.getByRole('button', { name: 'Bosnian', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'bs')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'bs')
  await page.getByRole('button', { name: /BS$/ }).first().click()
  await page.getByRole('button', { name: 'English', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('opportunities can recover from an interrupted request, and announce loading and empty states', async ({ newPage }) => {
  const page = await newPage()
  const url = '**/api/opportunities'
  await page.route(url, (route) => route.abort('aborted'), { times: 1 })
  await page.goto('/opportunities')
  await expect(page.getByRole('alert')).toContainText(/can't reach the server/i)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('link', { name: 'Read more' }).first()).toBeVisible()
  await expect(page.getByText('Sample data', { exact: true }).first()).toBeVisible()

  let finishResponse!: () => void
  const pending = new Promise<void>((resolve) => { finishResponse = resolve })
  await page.route(url, async (route) => {
    await pending
    await route.fulfill({ json: { items: [] } })
  })
  try {
    await page.reload()
    await expect(page.getByRole('main').getByRole('status')).toContainText('Loading')
  } finally {
    finishResponse()
  }
  await expect(page.getByRole('heading', { name: 'Nothing open right now' })).toBeVisible()
})
