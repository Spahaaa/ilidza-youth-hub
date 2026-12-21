import { expect, test } from '@playwright/test'
import type { Browser, Page } from '@playwright/test'

// Every person has their own browser context, like three people on three computers.
async function login(browser: Browser, name: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage()
  await page.goto('/login')
  await page.getByLabel('Email').fill(`${name}@demo.test`)
  await page.getByLabel('Password').fill('Demo1234!')
  await page.locator('form').getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL('/')
  return page
}

// A number from the Impact page, e.g. 2 for "Help completed"
async function impact(page: Page, label: string): Promise<number> {
  await page.goto('/impact')
  const card = page.locator('[data-slot=card]').filter({ hasText: label })
  return Number(await card.locator('.sr-only').innerText())
}

test('from asking for help to the number on the Impact page', async ({ browser }) => {
  const title = 'Help preparing for a job interview'
  const amina = await login(browser, 'amina')
  const admin = await login(browser, 'admin')
  const emir = await login(browser, 'emir')
  const completedBefore = await impact(amina, 'Help completed')
  const hoursBefore = await impact(amina, 'Volunteer hours')

  await test.step('Amina asks for help', async () => {
    await amina.goto('/help/new')
    await amina.getByText('Interview prep').click()
    await amina.getByLabel('Title').fill(title)
    await amina.getByLabel('Description').fill('I have an interview on Friday and I would like to practise.')
    await amina.getByRole('button', { name: 'Send request' }).click()
    await expect(amina.getByRole('heading', { level: 1, name: title })).toBeVisible()
    await expect(amina.getByText('It is not public yet.')).toBeVisible()
  })

  await test.step('Emir cannot see it yet', async () => {
    await emir.goto('/help')
    await expect(emir.getByText('2 open requests')).toBeVisible()
    await expect(emir.getByRole('link', { name: title })).toHaveCount(0)
  })

  await test.step('the admin approves it', async () => {
    await admin.goto('/admin')
    await admin.getByRole('button', { name: `Approve: ${title}` }).click()
    await expect(admin.getByText('Approved. The request is now public.')).toBeVisible()
  })

  await test.step('Emir offers help', async () => {
    await emir.goto('/help')
    await emir.getByRole('link', { name: title }).click()
    await emir.getByLabel('Message (optional)').fill('I can practise with you.')
    await emir.getByRole('button', { name: 'I want to help' }).click()
    await expect(emir.getByRole('button', { name: 'Withdraw offer' })).toBeVisible()
  })

  await test.step('Amina accepts', async () => {
    await amina.reload()
    await expect(amina.getByText('I can practise with you.')).toBeVisible()
    await amina.getByRole('button', { name: 'Accept' }).click()
    await amina.getByRole('alertdialog').getByRole('button', { name: 'Accept' }).click()
    await expect(amina.getByText('You chose a volunteer.')).toBeVisible()
    await expect(amina.getByRole('heading', { name: 'Chat with Emir K.' })).toHaveCount(0)
  })

  await test.step('the admin confirms the match', async () => {
    await admin.goto('/admin')
    await admin.getByRole('button', { name: `Confirm match: ${title}` }).click()
    await expect(admin.getByText('The match is confirmed. They can now chat.')).toBeVisible()
    await amina.reload()
    await expect(amina.getByRole('heading', { name: 'Chat with Emir K.' })).toBeVisible()
  })

  await test.step('they write to each other, without reloading', async () => {
    await emir.reload()
    await amina.getByLabel('Message', { exact: true }).fill('Hi Emir! Does Wednesday work?')
    await amina.keyboard.press('Enter')
    await expect(emir.getByText('Hi Emir! Does Wednesday work?')).toBeVisible()
    await emir.getByLabel('Message', { exact: true }).fill('Yes, at 18:00.')
    await emir.keyboard.press('Enter')
    await expect(amina.getByText('Yes, at 18:00.')).toBeVisible()
  })

  await test.step('Amina confirms one hour of help', async () => {
    await amina.getByRole('button', { name: 'Mark as completed' }).click()
    const dialog = amina.getByRole('dialog')
    await dialog.getByLabel('How many hours did the help take?').fill('1')
    await dialog.getByRole('button', { name: 'Mark as completed' }).click()
    await expect(amina.getByText('This conversation is closed')).toBeVisible()
  })

  await test.step('the numbers went up', async () => {
    expect(await impact(amina, 'Help completed')).toBe(completedBefore + 1)
    expect(await impact(amina, 'Volunteer hours')).toBe(hoursBefore + 1)
  })
})
