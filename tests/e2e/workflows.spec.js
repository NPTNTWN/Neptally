import { expect } from '@playwright/test'
import {
  action, appPath, backToSession, chooseExpenseAction, createSession, dialog, enterExpense, field, navigate, onlySession, openSettlement,
  openMoreOptions, quickSplit, startSetup, storedDocument, test, testRow,
} from './support.js'

test.beforeEach(async ({ page }) => {
  await page.goto(appPath)
})

test('C09 resumes a setup draft after reload and reopening the page', async ({ context, page }) => {
  await startSetup(page, 'New Session', ['Aster'], 'Incomplete setup')
  await navigate(page, 'Home')
  await expect(action(page.getByRole('main'), /^resume/i)).toBeVisible()
  expect((await storedDocument(page)).sessions).toHaveLength(0)
  await action(page.getByRole('main'), 'Quick Split').click()
  await expect(dialog(page)).toBeHidden()
  await expect(field(page.getByRole('main'), 'Amount')).toBeVisible()
  await action(page.getByRole('main'), 'Back').click()
  await page.reload()
  await expect(action(page.getByRole('main'), /^resume/i)).toBeVisible()
  await page.close()
  const reopened = await context.newPage()
  await reopened.goto(appPath)
  await action(reopened.getByRole('main'), /^resume/i).click()
  await expect(field(reopened.getByRole('main'), /^session name\b/i)).toHaveValue('Incomplete setup')
  await expect(reopened.getByRole('checkbox', { name: 'Aster', exact: true })).toBeChecked()
})

test('C09 keeps edit and new drafts out of committed totals and confirms discard', async ({ context, page }) => {
  const main = await createSession(page, ['Aster'])
  await action(main, 'Add expense').click()
  await enterExpense(main, { description: 'Original expense', amount: '10.00' })
  await action(main, 'Save').click()
  const original = (await onlySession(page)).expenses[0]
  const sessionUrl = page.url()

  await chooseExpenseAction(testRow(page.getByTestId('expenses'), 'Original expense'), 'Edit')
  await enterExpense(main, { description: 'Unsaved change', amount: '99.00' })
  await navigate(page, 'Home')
  await page.reload()
  expect((await onlySession(page)).expenses).toEqual([original])
  await action(main, /^resume/i).click()
  await expect(field(main, 'Description')).toHaveValue('Unsaved change')
  await expect(field(main, 'Amount')).toHaveValue('99.00')

  await page.goto(sessionUrl)
  await action(main, 'Add expense').click()
  await expect(dialog(page)).toContainText(/draft/i)
  await action(dialog(page), /^discard/i).click()
  await expect(dialog(page)).toContainText(/discard/i)
  await action(dialog(page), 'Cancel').click()
  expect((await onlySession(page)).expenses).toEqual([original])

  await page.goto(sessionUrl)
  await action(main, 'Add expense').click()
  await action(dialog(page), /^discard/i).click()
  await action(dialog(page), /^(discard|confirm)/i).click()
  await enterExpense(main, { description: 'New unsaved expense', amount: '23.45' })
  await navigate(page, 'Home')
  await page.close()
  const reopened = await context.newPage()
  await reopened.goto(appPath)
  await action(reopened.getByRole('main'), /^resume/i).click()
  await expect(field(reopened.getByRole('main'), 'Description')).toHaveValue('New unsaved expense')
  await expect(field(reopened.getByRole('main'), 'Amount')).toHaveValue('23.45')
  expect((await onlySession(reopened)).expenses).toEqual([original])
})

test('C09 deleting an expense explicitly warns before its edit draft is discarded', async ({ page }) => {
  const main = await createSession(page, ['Aster'])
  await action(main, 'Add expense').click()
  await enterExpense(main, { description: 'Draft target', amount: '10.00' })
  await action(main, 'Save').click()
  const original = await onlySession(page)
  const sessionUrl = page.url()
  const expense = testRow(page.getByTestId('expenses'), 'Draft target')
  await chooseExpenseAction(expense, 'Edit')
  await field(main, 'Amount').fill('11.23')
  await page.goto(sessionUrl)

  await chooseExpenseAction(expense, 'Delete')
  const confirmation = dialog(page)
  await expect(confirmation).toContainText(/edit draft.*discard|discard.*edit draft/i)
  await action(confirmation, 'Cancel').click()
  expect((await onlySession(page)).expenses).toEqual(original.expenses)
  await action(main, 'Resume draft').click()
  await expect(field(main, 'Amount')).toHaveValue('11.23')

  await page.goto(sessionUrl)
  await chooseExpenseAction(expense, 'Delete')
  await action(confirmation, 'Confirm').click()
  const data = await storedDocument(page)
  expect(data.sessions[0].expenses).toHaveLength(0)
  expect(data.drafts.bySessionId).not.toHaveProperty(original.id)
})

test('C14 saving session details restores focus to the surviving action menu', async ({ page }) => {
  const main = await createSession(page, ['Aster'])
  const sessionActions = main.getByTestId('session-actions')
  const more = action(sessionActions, /^More actions\b/i)
  await more.click()
  await action(sessionActions, 'Edit session').click()
  await field(dialog(page), 'Session name').fill('Renamed for focus')
  await action(dialog(page), 'Save').click()
  await expect(main.getByRole('heading', { name: 'Renamed for focus' })).toBeVisible()
  await expect(more).toBeFocused()
})

for (const scenario of [
  { description: 'Lotus dinner', prefill: 'Lotus dinner' },
  { description: '', prefill: 'Expense' },
]) {
  test(`C10 converts a Quick Split named ${scenario.prefill} without duplicating the original bill`, async ({ page }) => {
    const main = await quickSplit(page, ['Aster'])
    await enterExpense(main, { description: scenario.description, amount: '10.00', payer: 'Aster' })
    await action(main, 'Save & view settlement').click()
    await expect(action(main, 'Back')).toBeVisible()
    await action(main, 'Mark as paid').click()
    await action(dialog(page), 'Confirm').click()
    await openMoreOptions(main)
    await action(main, 'Convert to session').click()
    const modal = dialog(page)
    await expect(modal).toContainText(/convert/i)
    await expect(field(modal, /^session name\b/i)).toHaveValue(scenario.prefill)

    const before = await onlySession(page)
    expect(before.kind).toBe('quick')
    expect(before.expenses).toHaveLength(1)
    expect(before.payments).toHaveLength(1)
    await action(modal, 'Cancel').click()
    await openSettlement(main)
    expect((await onlySession(page)).expenses).toEqual(before.expenses)

    await action(main, 'Convert to session').click()
    await field(modal, /^session name\b/i).fill('Renamed synthetic session')
    await action(modal, 'Convert').click()
    await action(main, 'Add expense').click()
    await expect(field(main, 'Amount')).toHaveValue('')
    expect(await onlySession(page)).toMatchObject({
      id: before.id, kind: 'session', name: 'Renamed synthetic session', expenses: before.expenses, payments: before.payments,
    })
    await enterExpense(main, { description: 'Second expense', amount: '12.34' })
    await action(main, 'Save').click()
    expect((await onlySession(page)).expenses.map(expense => expense.totalMinor)).toEqual([1000, 1234])
  })
}

test('C10 a settled open session completes separately and must reopen to edit finances', async ({ page }) => {
  const main = await createSession(page, ['Aster'])
  await action(main, 'Add expense').click()
  await enterExpense(main, { description: 'Already balanced', amount: '10.00', payer: 'Aster', beneficiaries: ['Aster'] })
  await action(main, 'Save').click()
  const saved = await onlySession(page)
  expect(saved.status).toBe('open')
  expect(saved.payments).toEqual([])
  await openSettlement(main)
  await expect(page.getByTestId('transfers')).not.toContainText(/\d+\.\d{2}/)
  await action(main, 'Complete session').click()
  if (await dialog(page).isVisible()) await action(dialog(page), /^(complete|confirm)/i).click()
  expect((await onlySession(page)).status).toBe('completed')
  const repayment = action(main, 'Record repayment')
  expect(await repayment.isVisible() && await repayment.isEnabled()).toBe(false)
  await backToSession(main)
  const sessionActions = main.getByTestId('session-actions')
  await action(sessionActions, /^More actions\b/i).click()
  await action(sessionActions, 'Edit session').click()
  const sessionDetails = dialog(page)
  await expect(field(sessionDetails, 'Currency')).toBeDisabled()
  await field(sessionDetails, 'Session name').fill('Completed session corrected')
  await field(sessionDetails, 'Date').fill('2024-02-09')
  await action(sessionDetails, 'Save').click()
  expect(await onlySession(page)).toMatchObject({
    name: 'Completed session corrected', eventDate: '2024-02-09', status: 'completed', expenses: saved.expenses,
  })

  await navigate(page, 'History')
  await action(main, 'Completed').click()
  const completed = testRow(page.getByTestId('history-sessions'), 'Completed session corrected')
  await expect(completed).toBeVisible()
  await completed.getByRole('link').click()
  const addExpense = action(main, 'Add expense')
  expect(await addExpense.isVisible() && await addExpense.isEnabled()).toBe(false)
  await openSettlement(main)
  await action(main, 'Reopen').click()
  if (await dialog(page).isVisible()) await action(dialog(page), /^(reopen|confirm)/i).click()
  expect(await onlySession(page)).toMatchObject({ status: 'open', expenses: saved.expenses, payments: [] })
  await backToSession(main)
  await expect(action(main, 'Add expense')).toBeEnabled()
})

test('C10 completion is blocked for empty sessions and when a draft is pending', async ({ page }) => {
  const main = await createSession(page, ['Aster'])
  const sessionUrl = page.url()
  await openSettlement(main)
  const complete = action(main, 'Complete session')
  expect(await complete.isVisible() && await complete.isEnabled()).toBe(false)

  await page.goto(sessionUrl)
  await action(main, 'Add expense').click()
  await enterExpense(main, { description: 'Committed bill', amount: '10.00', payer: 'Aster', beneficiaries: ['Aster'] })
  await action(main, 'Save & add another').click()
  await expect(field(main, 'Paid by')).toHaveValue((await onlySession(page)).expenses[0].payerId)
  await expect(field(main, 'Amount')).toHaveValue('')
  await enterExpense(main, { description: 'Unsaved bill', amount: '20.00' })
  await page.goto(sessionUrl)
  await openSettlement(main)
  expect(await complete.isVisible() && await complete.isEnabled()).toBe(false)
  expect((await onlySession(page)).expenses.map(expense => expense.totalMinor)).toEqual([1000])
  expect((await onlySession(page)).status).toBe('open')
})

test('C11 language, theme, and default currency persist independently of existing money', async ({ page }) => {
  const main = await quickSplit(page, ['Aster'])
  await enterExpense(main, { description: 'Synthetic café', amount: '37.00' })
  await action(main, 'Save & view settlement').click()
  const original = await onlySession(page)
  expect(original.currency).toBe('CNY')

  await navigate(page, 'Settings')
  await main.getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '฿ THB' }).click()
  const current = await page.locator('html').getAttribute('data-theme')
  const opposite = current === 'dark' ? 'light' : 'dark'
  const header = page.getByRole('banner')
  await action(header, 'Theme').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', opposite)
  await action(header, 'Language').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  expect((await storedDocument(page)).preferences).toMatchObject({ language: 'th', theme: opposite, defaultCurrency: 'THB' })
  expect(await onlySession(page)).toMatchObject({
    id: original.id, currency: 'CNY', expenses: original.expenses,
  })
  await expect(page.getByRole('heading', { name: 'ตั้งค่า', exact: true })).toBeVisible()
})

test('autocomplete deduplicates recent matches and inserts only text on keyboard selection', async ({ page }) => {
  const main = await createSession(page, ['Aster'])
  for (const [index, description] of [
    'Garden tea', 'Garden rice', 'Garden salad', 'Garden eggs',
    'Garden juice', 'Garden juice', 'ชานมทดสอบ',
  ].entries()) {
    await action(main, 'Add expense').click()
    await enterExpense(main, { description, amount: index === 5 ? '12.35' : '12.34' })
    await action(main, 'Save').click()
  }
  await action(main, 'Add expense').click()
  const description = field(main, 'Description')
  const options = main.getByRole('listbox').getByRole('option')
  await description.fill('GaRd')
  await expect(options).toHaveText(['Garden juice', 'Garden eggs', 'Garden salad', 'Garden rice'])
  await description.press('ArrowDown')
  await description.press('Enter')
  await expect(description).toHaveValue('Garden juice')
  await expect(field(main, 'Amount')).toHaveValue('')
  expect((await onlySession(page)).expenses).toHaveLength(7)
  await description.fill('นม')
  await expect(options).toHaveText(['ชานมทดสอบ'])
})
