import { expect } from '@playwright/test'
import { impact, test } from './fixtures'

test('from asking for help to the number on the Impact page', async ({ newPage }) => {
  const title = 'Help preparing for a job interview'
  const amina = await newPage('amina')
  const admin = await newPage('admin')
  const emir = await newPage('emir')
  const observer = await newPage('dino')
  const completedBefore = await impact(amina, 'Help completed')
  const hoursBefore = await impact(amina, 'Volunteer hours')

  await test.step('Amina asks for help', async () => {
    await amina.goto('/help/new')
    await amina.getByText('Interview prep').click()
    await amina.getByLabel('Title').fill(title)
    await amina.getByLabel('Description').fill('I have an interview on Friday and I would like to practise.')
    await amina.getByRole('checkbox', { name: 'Ask anonymously' }).check()
    await amina.getByRole('button', { name: 'Send request' }).click()
    await expect(amina.getByRole('heading', { level: 1, name: title })).toBeVisible()
    await expect(amina.getByText('It is not public yet.')).toBeVisible()
    expect((await observer.request.get(new URL(amina.url()).pathname.replace('/help/', '/api/help-requests/'))).status()).toBe(404)
    expect(await impact(observer, 'Help completed')).toBe(completedBefore)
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
    const requestHeader = emir.locator('main header').filter({
      has: emir.getByRole('heading', { level: 1, name: title }),
    })
    await expect(requestHeader.getByText('Someone anonymous', { exact: true })).toBeVisible()
    await expect(requestHeader.getByText('Amina H.', { exact: true })).toHaveCount(0)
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
    await expect(emir.getByText('Amina H.', { exact: true }).first()).toBeVisible()
    const requestPath = new URL(emir.url()).pathname.replace('/help/', '/api/help-requests/')
    expect((await observer.request.get(`${requestPath}/messages`)).status()).toBe(404)
    const message = '<em>Hi Emir!</em> Does Wednesday work?'
    await amina.getByLabel('Message', { exact: true }).fill(message)
    await amina.keyboard.press('Enter')
    await expect(emir.getByRole('log').getByText(message, { exact: true })).toBeVisible()
    await expect(emir.getByRole('log').locator('em')).toHaveCount(0)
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
    const completionPath = new URL(amina.url()).pathname.replace('/help/', '/api/help-requests/') + '/complete'
    const replay = await amina.request.post(completionPath, { data: { hours: 9 } })
    expect(replay.status()).toBe(409)
    expect((await replay.json()).error.code).toBe('INVALID_TRANSITION')
  })

  await test.step('the numbers went up', async () => {
    expect(await impact(amina, 'Help completed')).toBe(completedBefore + 1)
    expect(await impact(amina, 'Volunteer hours')).toBe(hoursBefore + 1)
  })
})
