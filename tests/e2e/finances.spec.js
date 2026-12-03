import { expect } from '@playwright/test'
import {
  action, appPath, backToSession, chooseExpenseAction, createSession, dialog, enterExpense, field, onlySession,
  openMoreOptions, openSettlement, quickSplit, storedDocument, storedRaw, submitManualRepayment, test, testRow,
} from './support.js'

test.beforeEach(async ({ page }) => {
  await page.goto(appPath)
})

for (const example of [
  {
    title: 'three beneficiaries excluding the payer',
    amount: '10.00', totalMinor: 1000, creditMinor: 2, shareMinor: 334,
    beneficiaries: ['Beryl', 'Citrine', 'Dahlia'], contacts: ['Aster', 'Beryl', 'Citrine', 'Dahlia'],
    transferMinor: '3.34',
  },
  {
    title: 'a one-cent bill split four ways including the payer',
    amount: '0.01', totalMinor: 1, creditMinor: 3, shareMinor: 1,
    beneficiaries: ['Aster', 'Beryl', 'Citrine', 'Dahlia'], contacts: ['Aster', 'Beryl', 'Citrine', 'Dahlia'],
    transferMinor: '0.01',
  },
]) {
  test(`C02 asks for explicit acknowledgement for ${example.title}`, async ({ page }) => {
    const main = await quickSplit(page, example.contacts)
    await enterExpense(main, {
      amount: example.amount, description: 'Rounding fixture', payer: 'Aster', beneficiaries: example.beneficiaries,
    })

    await action(main, 'Save & view settlement').click()
    const confirmation = dialog(page)
    await expect(confirmation).toBeVisible()
    await expect(confirmation).toContainText(/rounding|reimburse/i)
    expect((await storedDocument(page)).sessions.flatMap(session => session.expenses)).toHaveLength(0)
    await action(confirmation, 'Cancel').click()
    expect((await storedDocument(page)).sessions.flatMap(session => session.expenses)).toHaveLength(0)
    await expect(field(main, 'Amount')).toHaveValue(example.amount)

    await action(main, 'Save & view settlement').click()
    await action(confirmation, /^(acknowledge|save anyway|confirm|continue)/i).click()
    await openSettlement(main)
    await expect(page.getByTestId('transfers')).toContainText(`¥${example.transferMinor}`)

    const { expenses } = await onlySession(page)
    expect(expenses).toHaveLength(1)
    const [expense] = expenses
    expect(expense.totalMinor).toBe(example.totalMinor)
    expect(expense.allocation.roundingCreditMinor).toBe(example.creditMinor)
    expect(expense.acknowledgement).toBeTruthy()
    expect(expense.policyId).toBeTruthy()
    const shares = Object.values(expense.allocation.nominalShares)
    expect(shares).toEqual(example.beneficiaries.map(() => example.shareMinor))
    expect(shares.reduce((sum, share) => sum + share, 0) - example.creditMinor).toBe(example.totalMinor)
  })
}

test('C02 and C05 exact-amount fallback starts blank and rejects invalid totals', async ({ page }) => {
  const main = await quickSplit(page, ['Aster', 'Beryl', 'Citrine', 'Dahlia'])
  await enterExpense(main, {
    description: 'Exact fallback fixture', amount: '10.00', payer: 'Aster',
    beneficiaries: ['Beryl', 'Citrine', 'Dahlia'],
  })
  await action(main, 'Save & view settlement').click()
  await action(dialog(page), 'Use exact amounts').click()
  await expect(main.getByRole('radio', { name: 'By amount' })).toBeChecked()
  for (const name of ['Beryl', 'Citrine', 'Dahlia']) {
    await expect(field(main, name)).toHaveValue('')
  }
  await field(main, 'Citrine').fill('3.33')
  await field(main, 'Dahlia').fill('3.33')
  for (const invalid of ['1.00', '-3.34', '3.334', '99999999999999.00']) {
    await field(main, 'Beryl').fill(invalid)
    const beforeSubmit = await storedRaw(page)
    await action(main, 'Save & view settlement').click()
    await expect(main.getByText(/shares that add up to the bill total/i)).toBeVisible()
    const { sessions, drafts } = await storedDocument(page)
    expect(sessions).toHaveLength(0)
    expect(sessions.flatMap(session => session.expenses)).toHaveLength(0)
    expect(sessions.flatMap(session => session.payments)).toHaveLength(0)
    expect(await storedRaw(page)).toBe(beforeSubmit)
    expect(Object.values(drafts.quick.expense.customAmounts)).toContain(invalid)
  }
  await action(page.getByRole('navigation'), 'Home').click()
  await page.reload()
  await action(main, /resume.*Quick Split/i).click()
  await expect(field(main, 'Beryl')).toHaveValue('99999999999999.00')
  await expect(field(main, 'Citrine')).toHaveValue('3.33')
  await expect(field(main, 'Dahlia')).toHaveValue('3.33')
  await field(main, 'Beryl').fill('3.34')
  const beforeSave = await storedDocument(page)
  await action(main, 'Save & view settlement').click()
  await openSettlement(main)
  const saved = await storedDocument(page)
  expect(saved.revision).toBe(beforeSave.revision + 1)
  expect(saved.sessions).toHaveLength(1)
  expect(saved.sessions[0].expenses).toHaveLength(1)
  expect(saved.sessions[0].payments).toHaveLength(0)
  expect(saved.drafts.quick).toBeNull()
  const [expense] = saved.sessions[0].expenses
  expect(expense).toMatchObject({ totalMinor: 1000, method: 'custom', acknowledgement: null })
  expect(expense.allocation.roundingCreditMinor).toBe(0)
  expect(Object.values(expense.allocation.nominalShares).sort()).toEqual([333, 333, 334])
})

test('C04 item rows derive the bill total and allocate according to each row', async ({ page }, testInfo) => {
  const main = await quickSplit(page, ['Aster', 'Beryl', 'Citrine'])
  await enterExpense(main, { description: 'Itemized fixture', payer: 'Aster' })
  await main.getByRole('radio', { name: 'By item' }).check()
  const items = [
    { name: 'Shared plate', amount: '120.00' },
    { name: 'Beef', amount: '60.00', people: ['You', 'Aster'] },
    { name: 'Drinks', amount: '24.00', people: ['Beryl', 'Citrine'] },
    { name: 'Rice', amount: '16.00' },
  ]
  for (const [index, item] of items.entries()) {
    if (index > 0) await action(main, 'Add item').click()
    const row = main.getByRole('group', { name: `Item ${index + 1}`, exact: true })
    await field(row, 'Item name').fill(item.name)
    await field(row, 'Amount').fill(item.amount)
    if (item.people) {
      await action(row, 'Clear').click()
      for (const person of item.people) await row.getByRole('checkbox', { name: person, exact: true }).check()
    }
  }
  await expect(page.getByTestId('allocation-preview')).toContainText('¥220.00')
  await action(main, 'Save & view settlement').click()
  await openSettlement(main)
  await openMoreOptions(main)
  const balance = testRow(page.getByTestId('balances'), 'Aster')
  await expect(balance).toContainText(/To receive\s*¥156\.00/)
  const detail = testRow(page.getByTestId('balance-details'), 'Aster')
  await expect(detail).toBeHidden()
  await main.getByText('Balance details', { exact: true }).click()
  await expect(detail.getByText(/own share.*¥64\.00/i)).toBeVisible()
  await expect(detail.getByText(/rounding credit.*¥0\.00/i)).toBeVisible()
  const data = await storedDocument(page)
  const [expense] = data.sessions[0].expenses
  expect(expense.totalMinor).toBe(22000)
  expect(expense.allocation.roundingCreditMinor).toBe(0)
  for (const [person, share] of [['', 6400], ['Aster', 6400], ['Beryl', 4600], ['Citrine', 4600]]) {
    const { id } = data.people.find(entry => entry.name === person)
    expect(expense.allocation.nominalShares[id]).toBe(share)
  }
  await page.screenshot({ path: testInfo.outputPath('settlement.png'), fullPage: true })
})

test('C07 preserves repayments through corrections and records only confirmed overpayments', async ({ page }) => {
  const main = await createSession(page, ['Aster', 'Beryl'])
  await action(main, 'Add expense').click()
  await enterExpense(main, { amount: '10.00', description: 'Test meal', payer: 'Aster', beneficiaries: ['Beryl'] })
  await action(main, 'Save').click()
  const original = (await onlySession(page)).expenses[0]
  await action(main, 'Add expense').click()
  await enterExpense(main, { amount: '2.00', description: 'Unrelated coffee', payer: 'Aster', beneficiaries: ['Aster'] })
  await action(main, 'Save').click()
  const unrelated = (await onlySession(page)).expenses[1]

  await openSettlement(main)
  const transfers = page.getByTestId('transfers')
  await expect(page.getByTestId('expenses')).toBeHidden()
  await expect(transfers).toContainText(/Beryl[\s\S]*Aster[\s\S]*10\.00/)
  await expect(page.getByTestId('outstanding-total')).toContainText('¥10.00')
  await submitManualRepayment(page, main, 'Beryl', 'Aster', '4.00')
  await expect(dialog(page)).toBeHidden()
  await expect(transfers).toContainText(/Beryl[\s\S]*Aster[\s\S]*6\.00/)
  await expect(page.getByTestId('outstanding-total')).toContainText('¥6.00')
  const partial = (await onlySession(page)).payments[0]
  expect(partial.amountMinor).toBe(400)

  await submitManualRepayment(page, main, 'Beryl', 'Aster', '7.00')
  await expect(dialog(page)).toContainText(/exceeds|overpay/i)
  await action(dialog(page), 'Cancel').click()
  expect((await onlySession(page)).payments).toEqual([partial])
  await expect(transfers).toContainText(/Beryl[\s\S]*Aster[\s\S]*6\.00/)

  await submitManualRepayment(page, main, 'Beryl', 'Aster', '7.00')
  await action(dialog(page), /^(confirm|record anyway)/i).click()
  await expect(dialog(page)).toBeHidden()
  await expect(transfers).toContainText(/Aster[\s\S]*Beryl[\s\S]*1\.00/)
  await expect(page.getByTestId('outstanding-total')).toContainText('¥1.00')
  const afterOverpayment = await onlySession(page)
  expect(afterOverpayment.payments.map(payment => payment.amountMinor)).toEqual([400, 700])

  await backToSession(main)
  const expenses = page.getByTestId('expenses')
  await chooseExpenseAction(testRow(expenses, 'Test meal'), 'Edit')
  await field(main, 'Description').fill('Corrected test meal')
  await field(main, /date/i).fill('2024-04-13')
  await action(main, 'Save').click()
  const afterEdit = await onlySession(page)
  expect(afterEdit.expenses[0]).toMatchObject({
    id: original.id, expenseDate: '2024-04-13', allocation: original.allocation, policyId: original.policyId,
  })
  expect(afterEdit.payments).toEqual(afterOverpayment.payments)

  await chooseExpenseAction(testRow(expenses, 'Corrected test meal'), 'Delete')
  await action(dialog(page), /^(delete|confirm)/i).click()
  expect((await onlySession(page)).expenses).toEqual([unrelated])
  await action(page, 'Undo').click()
  const afterUndo = await onlySession(page)
  expect(afterUndo.expenses).toEqual(afterEdit.expenses)
  expect(afterUndo.payments).toEqual(afterOverpayment.payments)

  await openSettlement(main)
  await openMoreOptions(main)
  const overpaymentRow = testRow(page.getByTestId('payments'), /7\.00/)
  await action(overpaymentRow, 'Undo repayment').click()
  await action(dialog(page), /^(undo|confirm)/i).click()
  await expect(transfers).toContainText(/Beryl[\s\S]*Aster[\s\S]*6\.00/)
  expect((await onlySession(page)).payments).toEqual([partial])

  await backToSession(main)
  await chooseExpenseAction(testRow(expenses, 'Corrected test meal'), 'Duplicate')
  await expect(field(main, 'Description')).toHaveValue('Corrected test meal')
  await expect(field(main, 'Amount')).toHaveValue('10.00')
  await expect(field(main, /date/i)).not.toHaveValue('2024-04-13')
  expect((await onlySession(page)).expenses).toEqual(afterEdit.expenses)
  await action(main, 'Save').click()
  await expect(dialog(page)).toHaveAccessibleName('Save a copy of this expense?')
  await action(dialog(page), 'Save as a separate expense').click()
  const afterDuplicate = await onlySession(page)
  expect(afterDuplicate.expenses).toHaveLength(3)
  expect(new Set(afterDuplicate.expenses.map(expense => expense.id)).size).toBe(3)
  expect(afterDuplicate.payments).toEqual([partial])
})

test('C07 applies a manual off-suggestion payment to the selected participants', async ({ page }) => {
  const main = await createSession(page, ['Aster', 'Beryl', 'Citrine', 'Dahlia'])
  for (const { payer, debtor, amount } of [
    { payer: 'Aster', debtor: 'Citrine', amount: '10.00' },
    { payer: 'Beryl', debtor: 'Dahlia', amount: '5.00' },
  ]) {
    await action(main, 'Add expense').click()
    await enterExpense(main, { amount, payer, beneficiaries: [debtor] })
    await action(main, 'Save').click()
  }
  await openSettlement(main)
  const transfers = page.getByTestId('transfers')
  await expect(transfers).toContainText(/Citrine[\s\S]*Aster[\s\S]*10\.00/)
  await expect(transfers).toContainText(/Dahlia[\s\S]*Beryl[\s\S]*5\.00/)
  await expect(page.getByTestId('outstanding-total')).toContainText('¥15.00')
  await submitManualRepayment(page, main, 'Citrine', 'Beryl', '3.00')
  await expect(dialog(page)).toBeHidden()
  const session = await onlySession(page)
  expect(session.payments).toHaveLength(1)
  expect(session.payments[0].amountMinor).toBe(300)
  await expect(transfers).toContainText(/Citrine[\s\S]*Aster[\s\S]*7\.00/)
  await expect(transfers).toContainText(/Dahlia[\s\S]*Beryl[\s\S]*2\.00/)
  await expect(page.getByTestId('outstanding-total')).toContainText('¥12.00')

  await action(testRow(transfers, /Citrine.*Aster/), 'Mark as paid').click()
  const modal = dialog(page)
  await expect(modal.getByText('Citrine → Aster · ¥7.00', { exact: true })).toBeVisible()
  await action(modal, 'Confirm').click()
  await expect(modal).toBeHidden()
  await expect(transfers).not.toContainText('Citrine')
  await expect(transfers).toContainText(/Dahlia[\s\S]*Beryl[\s\S]*2\.00/)
  await expect(page.getByTestId('outstanding-total')).toContainText('¥5.00')
  expect((await onlySession(page)).payments.map(payment => payment.amountMinor)).toEqual([300, 700])
})

