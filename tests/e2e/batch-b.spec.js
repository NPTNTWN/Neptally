import { expect } from '@playwright/test'
import { allocateEqual } from '../../calculations.js'
import { createEmptyDocument, validateDocument } from '../../storage.js'
import { action, appPath, chooseExpenseAction, createSession, dialog, enterExpense, field, navigate, openMoreOptions, quickSplit, storedDocument, test, testRow } from './support.js'

const stamp = '2026-11-30T09:30:00.000Z'
const date = '2026-11-30'

function fixture() {
  const doc = createEmptyDocument({ selfPersonId: 'owner', now: stamp })
  doc.people.push({ id: 'aster', name: 'Aster', archived: false, createdAt: stamp, updatedAt: stamp })
  const memberIds = ['owner', 'aster']
  const shared = { eventDate: date, currency: 'CNY', currencyLockedAt: stamp, createdAt: stamp, updatedAt: stamp,
    status: 'open', completedAt: null, memberIds, inactiveIds: [] }
  const expense = { id: 'dinner', description: 'Dinner bill', expenseDate: date, totalMinor: 1000, payerId: 'owner',
    method: 'equal', allocation: allocateEqual(1000, memberIds), policyId: 'ceil-v1', acknowledgement: null,
    createdAt: stamp, updatedAt: stamp }
  doc.sessions.push({ ...shared, id: 'trip', kind: 'session', name: 'Trip', expenses: [expense], payments: [] },
    { ...shared, id: 'quick', kind: 'quick', name: 'Quick dinner', expenses: [{ ...expense, id: 'quick-dinner', description: 'Quick dinner' }], payments: [] })
  return structuredClone(doc)
}

async function loadFixture(page, doc, route = 'home') {
  validateDocument(doc)
  await page.goto(`${appPath}#${route}`)
  await page.evaluate(data => localStorage.setItem('neptally:data', JSON.stringify(data)), doc)
  await page.reload()
  return page.getByRole('main')
}

test('Quick Split and New Session drafts recover independently', async ({ page }) => {
  await page.goto(appPath)
  const main = page.getByRole('main')
  await action(main, 'New Session').click()
  await field(main, 'Session name').fill('Unfinished session')
  await action(main, 'Back').click()
  await action(main, 'Quick Split').click()
  await expect(dialog(page)).toBeHidden()
  await field(main, 'Description').fill('Unfinished bill')
  await field(main, 'Amount').fill('12.01')
  await action(main, 'Back').click()
  await page.reload()
  await action(main, /resume.*quick split/i).click()
  await expect(field(main, 'Amount')).toHaveValue('12.01')
  await action(main, 'Back').click()
  await action(main, /resume.*new session/i).click()
  await expect(field(main, 'Session name')).toHaveValue('Unfinished session')
  const { drafts, sessions } = await storedDocument(page)
  expect(drafts.quick.expense.description).toBe('Unfinished bill')
  expect(drafts.setup.kind).toBe('session')
  expect(sessions).toHaveLength(0)
})

test('writing a new session draft preserves an older Quick Split setup draft', async ({ page }) => {
  const doc = fixture()
  doc.drafts.setup = { mode: 'setup', kind: 'quick', name: 'Older bill', eventDate: date,
    currency: 'THB', memberIds: ['owner', 'aster'] }
  const main = await loadFixture(page, doc)
  await action(main, 'New Session').click()
  await field(main, 'Session name').fill('Another draft')
  await action(main, 'Back').click()
  await action(main, /resume.*quick split/i).click()
  await expect(field(main, 'Date')).toHaveValue(date)
  await expect(field(main, 'Currency')).toHaveValue('THB')
  await expect(field(main, 'Description')).toHaveValue('Older bill')
  expect((await storedDocument(page)).drafts.setup.name).toBe('Another draft')
})

test('Quick Split returns to Home or History and regular sessions keep their parent route', async ({ page }) => {
  const main = await loadFixture(page, fixture())
  for (const tab of ['Home', 'History']) {
    await navigate(page, tab)
    await action(main, /Quick dinner/).click()
    await expect(main.getByRole('heading', { name: 'Settlement', exact: true })).toBeVisible()
    await action(main, 'Back').click()
    await expect(main.getByRole('heading', { name: tab === 'Home' ? 'Overview' : 'History', exact: true })).toBeVisible()
  }
  await action(main, /Trip/).click()
  await expect(main.getByRole('heading', { name: 'Trip', exact: true })).toBeVisible()
  await action(main, 'Settle').click()
  await action(main, 'Back to session').click()
  await action(main, 'Back').click()
  await expect(main.getByRole('heading', { name: 'History', exact: true })).toBeVisible()
})

test('moves one original expense with its ID and money in one storage revision', async ({ page }) => {
  await page.goto(appPath)
  const main = await createSession(page, ['Aster'], 'Trip')
  await action(main, 'Add expense').click()
  await enterExpense(main, { description: 'Bus', amount: '20.00', beneficiaries: ['Aster'] })
  await action(main, 'Save').click()
  await action(main, 'Settle').click()
  await action(main, 'Mark as paid').click()
  await action(dialog(page), 'Confirm').click()
  await navigate(page, 'Home')
  await quickSplit(page, [])
  await main.getByRole('group', { name: /joining/i }).getByRole('checkbox', { name: 'Aster', exact: true }).check()
  await enterExpense(main, { description: 'Dinner', amount: '17.01' })
  await action(main, 'Save & view settlement').click()
  const before = await storedDocument(page)
  const [destination, source] = before.sessions
  await openMoreOptions(main)
  await action(main, 'Move to existing session').click()
  await field(dialog(page), 'Destination session').selectOption(destination.id)
  await expect(dialog(page)).toContainText('¥37.01')
  await action(dialog(page), 'Cancel').click()
  expect(await storedDocument(page)).toEqual(before)
  await openMoreOptions(main)
  await action(main, 'Move to existing session').click()
  await field(dialog(page), 'Destination session').selectOption(destination.id)
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    window.moveWrites = [];
    Storage.prototype.setItem = function (key, value) {
      if (key === 'neptally:data') window.moveWrites.push(JSON.parse(value));
      return write.call(this, key, value);
    }
  })
  await action(dialog(page), 'Move expense').click()
  await expect(main.getByRole('heading', { name: 'Trip', exact: true })).toBeVisible()
  const after = await storedDocument(page)
  expect(await page.evaluate(() => window.moveWrites)).toEqual([after])
  expect(after.revision).toBe(before.revision + 1)
  expect(after.sessions).toHaveLength(1)
  expect(after.sessions[0]).toMatchObject({ id: destination.id, expenses: [...destination.expenses, ...source.expenses], payments: destination.payments })
})

test('incompatible moves and a failed storage write leave both sessions intact', async ({ page }) => {
  const draft = { mode: 'new', description: 'Unfinished', expenseDate: date, payerId: 'owner', method: 'equal',
    amount: '', beneficiaryIds: ['owner', 'aster'], customAmounts: {}, items: [] }
  const noMoveCases = [
    doc => { doc.sessions[0].currency = 'THB' },
    doc => { doc.sessions[0].inactiveIds = ['aster'] },
    doc => { doc.drafts.bySessionId.trip = draft },
    doc => { doc.drafts.bySessionId.quick = draft },
    doc => { doc.sessions[1].payments.push({ id: 'payment', fromId: 'aster', toId: 'owner', amountMinor: 100,
      paymentDate: date, createdAt: stamp }) },
    doc => { doc.sessions[0].status = 'completed'; doc.sessions[0].completedAt = stamp;
      doc.sessions[0].payments.push({ id: 'payment', fromId: 'aster', toId: 'owner', amountMinor: 500,
        paymentDate: date, createdAt: stamp }) },
  ]
  for (const makeIncompatible of noMoveCases) {
    const doc = fixture()
    makeIncompatible(doc)
    const main = await loadFixture(page, doc, 'settle/quick')
    await openMoreOptions(main)
    await action(main, 'Move to existing session').click()
    await expect(dialog(page)).toContainText('No compatible move.')
    await expect(action(dialog(page), 'Move expense')).toHaveCount(0)
    await action(dialog(page), 'Close').click()
    expect(await storedDocument(page)).toEqual(doc)
  }
  const opened = fixture()
  const stale = await loadFixture(page, opened, 'settle/quick')
  await openMoreOptions(stale)
  await action(stale, 'Move to existing session').click()
  await field(dialog(page), 'Destination session').selectOption('trip')
  const newer = structuredClone(opened)
  newer.sessions[0].inactiveIds = ['aster']
  newer.revision += 1
  await page.evaluate(data => localStorage.setItem('neptally:data', JSON.stringify(data)), newer)
  await action(dialog(page), 'Move expense').click()
  await expect(dialog(page)).toContainText('Moving requires working browser storage.')
  expect(await storedDocument(page)).toEqual(newer)
  await action(dialog(page), 'Cancel').click()

  const doc = fixture()
  const main = await loadFixture(page, doc, 'settle/quick')
  await openMoreOptions(main)
  await action(main, 'Move to existing session').click()
  await field(dialog(page), 'Destination session').selectOption('trip')
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Synthetic storage error', 'QuotaExceededError') } })
  await action(dialog(page), 'Move expense').click()
  await expect(dialog(page)).toContainText('Moving requires working browser storage.')
  expect(await storedDocument(page)).toEqual(doc)
  await action(dialog(page), 'Cancel').click()
  await expect(main.getByRole('heading', { name: 'Settlement' })).toBeVisible()
  await action(main, 'Back').click()
  await expect(page.getByTestId('active-sessions').getByRole('link')).toHaveCount(2)
})

test('duplicate review preserves a draft and moving a duplicate requires explicit continuation', async ({ page }) => {
  const doc = fixture()
  doc.sessions.pop()
  const main = await loadFixture(page, doc, 'session/trip')
  await chooseExpenseAction(testRow(page.getByTestId('expenses'), 'Dinner bill'), 'Edit')
  await action(main, 'Save').click()
  await expect(dialog(page)).toBeHidden()
  expect((await storedDocument(page)).sessions[0].expenses[0].id).toBe('dinner')
  await navigate(page, 'Home')
  await quickSplit(page, [])
  await main.getByRole('group', { name: /joining/i }).getByRole('checkbox', { name: 'Aster', exact: true }).check()
  await enterExpense(main, { description: '  DINNER   Bill  ', amount: '10' })
  await field(main, 'Date').fill(date)
  await action(main, 'Save & view settlement').click()
  await expect(dialog(page)).toHaveAccessibleName('Possible duplicate expense')
  await expect(dialog(page)).toContainText('Trip')
  await action(dialog(page), 'Review matching expense').click()
  await expect(testRow(page.getByTestId('expenses'), 'Dinner bill')).toBeVisible()
  await action(main, 'Back').click()
  await action(main, /resume.*quick split/i).click()
  await expect(field(main, 'Amount')).toHaveValue('10')
  await action(main, 'Save & view settlement').click()
  await action(dialog(page), 'Save as a separate expense').click()
  const before = await storedDocument(page)
  expect(before.sessions).toHaveLength(2)
  await openMoreOptions(main)
  await action(main, 'Move to existing session').click()
  await field(dialog(page), 'Destination session').selectOption('trip')
  await action(dialog(page), 'Move expense').click()
  await expect(dialog(page)).toHaveAccessibleName('Possible duplicate expense')
  await action(dialog(page), 'Cancel').click()
  expect(await storedDocument(page)).toEqual(before)
  await openMoreOptions(main)
  await action(main, 'Move to existing session').click()
  await field(dialog(page), 'Destination session').selectOption('trip')
  await action(dialog(page), 'Move expense').click()
  await action(dialog(page), 'Move as a separate expense').click()
  const after = await storedDocument(page)
  expect(after.revision).toBe(before.revision + 1)
  expect(after.sessions).toHaveLength(1)
  expect(after.sessions[0].expenses).toEqual(before.sessions.flatMap(session => session.expenses))
})

test('partial payment preselects the transfer, confirms overpayment and supports undo', async ({ page }) => {
  const main = await loadFixture(page, fixture(), 'settle/quick')
  const modal = dialog(page)
  await action(main, 'Mark as paid').click()
  await expect(modal).toContainText('Aster → You · ¥5.00')
  await expect(modal.getByRole('combobox')).toHaveCount(0)
  await action(modal, 'Cancel').click()
  await action(main, 'Record partial payment').click()
  await expect(modal).toContainText('¥5.00')
  await expect(field(modal, 'From')).toHaveValue('aster')
  await expect(field(modal, 'To')).toHaveValue('owner')
  await expect(field(modal, 'Amount')).toHaveValue('')
  await field(modal, 'Amount').fill('6')
  await action(modal, 'Confirm').click()
  await expect(modal.getByTestId('overpayment-warning')).toBeVisible()
  expect((await storedDocument(page)).sessions[1].payments).toHaveLength(0)
  await field(modal, 'Amount').fill('2.25')
  await action(modal, 'Confirm').click()
  await expect(page.getByTestId('outstanding-total')).toContainText('¥2.75')
  expect((await storedDocument(page)).sessions[1].payments[0]).toMatchObject({ fromId: 'aster', toId: 'owner', amountMinor: 225 })
  await action(main, 'Undo last repayment').click()
  await action(modal, 'Confirm').click()
  await expect(page.getByTestId('outstanding-total')).toContainText('¥5.00')
  expect((await storedDocument(page)).sessions[1].payments).toHaveLength(0)
})
