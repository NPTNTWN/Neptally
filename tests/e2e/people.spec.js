import { expect } from '@playwright/test'
import {
  action, addPerson, appPath, backToSession, createSession, dialog, enterExpense, field, navigate, onlySession,
  openSettlement, storedDocument, submitManualRepayment, test, testRow,
} from './support.js'

test('C08 archiving, renaming, and deactivating a contact preserve financial references', async ({ page }) => {
  await page.goto(appPath)
  const main = await createSession(page, ['Aster', 'Beryl'])
  await action(main, 'Add expense').click()
  await enterExpense(main, { description: 'Historical bill', amount: '10.00', payer: 'Aster', beneficiaries: ['Beryl'] })
  await action(main, 'Save').click()
  const sessionUrl = page.url()
  await openSettlement(main)

  await submitManualRepayment(page, main, 'Beryl', 'Aster', '4.00')
  const modal = dialog(page)
  await expect(modal).toBeHidden()
  const original = await onlySession(page)
  const contact = (await storedDocument(page)).people.find(person => person.name === 'Beryl')

  await backToSession(main)
  await action(main, 'Add expense').click()
  await enterExpense(main, { description: 'Current draft', amount: '3.00', beneficiaries: ['Beryl'] })
  await page.goto(sessionUrl)
  const roster = page.getByTestId('roster')
  const manage = main.getByText('Manage participants', { exact: true })
  await expect(roster).toBeHidden()
  await manage.click()
  await expect(roster).toBeVisible()
  await action(testRow(roster, 'Beryl'), 'Deactivate').click()
  await expect(modal).toContainText(/current draft/i)
  await action(modal, 'Cancel').click()
  expect((await storedDocument(page)).drafts.bySessionId[original.id].beneficiaryIds).toContain(contact.id)
  await action(testRow(roster, 'Beryl'), 'Deactivate').click()
  await action(modal, /^(deactivate|confirm)/i).click()
  const inactive = await onlySession(page)
  expect(inactive.inactiveIds).toContain(contact.id)
  expect(inactive.expenses).toEqual(original.expenses)
  expect(inactive.payments).toEqual(original.payments)
  expect((await storedDocument(page)).drafts.bySessionId[original.id].beneficiaryIds).not.toContain(contact.id)
  if (!(await roster.isVisible())) await manage.click()
  await action(testRow(roster, 'Beryl'), 'Reactivate').click()
  expect((await onlySession(page)).inactiveIds).not.toContain(contact.id)

  await navigate(page, 'People')
  const contacts = page.getByTestId('contacts')
  await action(testRow(contacts, 'Beryl'), 'Rename').click()
  await modal.getByRole('textbox').fill('Beryl corrected')
  await action(modal, /^(rename|save|confirm)/i).click()
  await action(testRow(contacts, 'Beryl corrected'), 'Archive').click()
  if (await modal.isVisible()) await action(modal, /^(archive|confirm)/i).click()
  expect((await storedDocument(page)).people.find(person => person.id === contact.id))
    .toMatchObject({ name: 'Beryl corrected', archived: true })
  expect(await onlySession(page)).toMatchObject({
    memberIds: original.memberIds, expenses: original.expenses, payments: original.payments,
  })

  await action(testRow(contacts, 'Beryl corrected'), 'Restore').click()
  expect((await storedDocument(page)).people.find(person => person.id === contact.id))
    .toMatchObject({ name: 'Beryl corrected', archived: false })
  await addPerson(main, 'Beryl corrected')
  const duplicates = (await storedDocument(page)).people.filter(person => person.name === 'Beryl corrected')
  expect(duplicates).toHaveLength(2)
  expect(new Set(duplicates.map(person => person.id)).size).toBe(2)

  await navigate(page, 'Home')
  await action(main, 'New Session').click()
  const matching = main.getByRole('checkbox', { name: /Beryl corrected/ })
  await expect(matching).toHaveCount(2)
  const labels = await matching.evaluateAll(inputs => inputs.map(input => (
    input.getAttribute('aria-label') ?? Array.from(input.labels, label => label.textContent.trim()).join(' ')
  )))
  expect(new Set(labels).size).toBe(2)
})

test('C08 applying a saved group skips archived contacts without deleting group membership', async ({ page }) => {
  await page.goto(appPath)
  await navigate(page, 'People')
  const main = page.getByRole('main')
  await addPerson(main, 'Aster')
  await addPerson(main, 'Beryl')
  await main.getByText('Saved groups', { exact: true }).click()
  await field(main, 'Group name').fill('Trip group')
  await main.getByRole('checkbox', { name: 'Aster', exact: true }).check()
  await main.getByRole('checkbox', { name: 'Beryl', exact: true }).check()
  await action(main, 'Save group').click()
  const { groups: [group], people } = await storedDocument(page)
  const aster = people.find(person => person.name === 'Aster')
  const beryl = people.find(person => person.name === 'Beryl')
  expect(group.memberIds).toEqual(expect.arrayContaining([aster.id, beryl.id]))

  await action(testRow(page.getByTestId('contacts'), 'Beryl'), 'Archive').click()
  const modal = dialog(page)
  if (await modal.isVisible()) await action(modal, /^(archive|confirm)/i).click()
  await navigate(page, 'Home')
  await action(main, 'New Session').click()
  const groupPicker = field(main, 'Saved groups')
  if (await groupPicker.isVisible()) {
    await groupPicker.selectOption({ label: 'Trip group' })
    if (await action(main, 'Apply').isVisible()) await action(main, 'Apply').click()
  } else {
    await action(main, 'Trip group').click()
  }
  await expect(main).toContainText(/archived people skipped.*1|1.*archived/i)
  await expect(main.getByRole('checkbox', { name: 'Aster', exact: true })).toBeChecked()
  await expect(main.getByRole('checkbox', { name: 'Beryl', exact: true })).toHaveCount(0)
  expect((await storedDocument(page)).groups[0].memberIds).toEqual(group.memberIds)
})
