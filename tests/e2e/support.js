import { expect, test as base } from '@playwright/test'
import { readFile } from 'node:fs/promises'

export const appPath = '/neptally/'
export const storageKey = 'neptally:data'

export const test = base.extend({
  uncaughtErrors: [async ({ context }, use) => {
    const errors = []
    const observe = page => page.on('pageerror', error => errors.push(error.message))
    context.pages().forEach(observe)
    context.on('page', observe)
    await use()
    expect(errors).toEqual([])
  }, { auto: true }],
})

export function action(scope, name) {
  const options = { name, exact: typeof name === 'string' }
  return scope.getByRole('button', options).or(scope.getByRole('link', options))
}

export function field(scope, name) {
  const options = { name, exact: typeof name === 'string' }
  return scope.getByRole('combobox', options).or(scope.getByLabel(name, { exact: options.exact }))
}

export function dialog(page) {
  return page.getByRole('dialog')
}

export async function navigate(page, name) {
  await action(page.getByRole('navigation').filter({ hasText: /history|ประวัติ/i }), name).click()
}

export async function storedRaw(page) {
  return page.evaluate(key => localStorage.getItem(key), storageKey)
}

export async function storedDocument(page) {
  return JSON.parse(await storedRaw(page))
}

export async function onlySession(page) {
  const data = await storedDocument(page)
  expect(data?.sessions).toHaveLength(1)
  return data.sessions[0]
}

export async function addPerson(scope, name) {
  const addDisclosure = action(scope, 'Add')
  if (await addDisclosure.isVisible() && !(await field(scope, 'New person').isVisible())) await addDisclosure.click()
  if (!(await field(scope, 'New person').isVisible())) {
    const disclosure = scope.getByText('Add new person', { exact: true });
    if (await disclosure.isVisible()) await disclosure.click();
  }
  await field(scope, 'New person').fill(name)
  await action(scope, 'Add person').click()
}

export async function startSetup(page, kind, people, name = '') {
  const main = page.getByRole('main')
  await action(main, kind).click()
  if (name) await field(main, kind === 'Quick Split' ? 'Description' : /^session name\b/i).fill(name)
  for (const person of people) {
    await addPerson(main, person)
    const roster = kind === 'Quick Split' ? main.getByRole('group', { name: /joining/i }) : main
    await roster.getByRole('checkbox', { name: person, exact: true }).check()
  }
  return main
}

export async function createSession(page, people, name = 'Synthetic dinner') {
  const main = await startSetup(page, 'New Session', people, name)
  await action(main, 'Create session').click()
  await expect(action(main, 'Add expense')).toBeVisible()
  return main
}

export async function quickSplit(page, people, name) {
  const main = await startSetup(page, 'Quick Split', people, name)
  await expect(field(main, 'Amount')).toBeVisible()
  return main
}

export async function enterExpense(main, { description, amount, payer, beneficiaries }) {
  if (description !== undefined) await field(main, 'Description').fill(description)
  if (amount !== undefined) await field(main, 'Amount').fill(amount)
  if (payer !== undefined) await field(main, 'Paid by').selectOption({ label: payer })
  if (beneficiaries !== undefined) {
    const disclosure = main.locator('.split-people:not([open]) > summary')
    if (await disclosure.count()) await disclosure.click()
    const split = main.locator('.expense-choices')
    const checkboxes = split.getByRole('checkbox')
    for (const checkbox of await checkboxes.all()) await checkbox.uncheck()
    for (const person of beneficiaries) {
      await split.getByRole('checkbox', { name: person, exact: true }).check()
    }
  }
}

export async function openSettlement(main) {
  const heading = main.getByRole('heading', { name: 'Settlement', exact: true })
  if (!(await heading.isVisible())) await action(main, 'Settle').click()
  await expect(heading).toBeVisible()
}

export async function backToSession(main) {
  await action(main, 'Back to session').or(action(main, 'View expense details')).click()
  await expect(main.getByRole('heading', { name: 'Settlement', exact: true })).toBeHidden()
}

export async function openMoreOptions(main) {
  const closed = main.locator('.settlement-more:not([open]) > summary')
  if (await closed.count()) await closed.click()
}

export async function chooseExpenseAction(row, name) {
  await action(row, /^More actions\b/i).click()
  await action(row, name).click()
}

export async function submitManualRepayment(page, main, from, to, amount) {
  await openMoreOptions(main)
  await action(main, 'Record repayment').click()
  const modal = dialog(page)
  await field(modal, 'From').selectOption({ label: from })
  await field(modal, 'To').selectOption({ label: to })
  await field(modal, 'Amount').fill(amount)
  await action(modal, 'Confirm').click()
}

export function testRow(list, text) {
  return list.getByRole('listitem').filter({ hasText: text })
}

export async function downloadBackup(page, scope = page) {
  const waiting = page.waitForEvent('download')
  await action(scope, /^(Export JSON|Export backup)$/).click()
  const download = await waiting
  expect(download.suggestedFilename()).toMatch(/\.json$/i)
  return JSON.parse(await readFile(await download.path(), 'utf8'))
}

export async function uploadBackup(page, json) {
  await field(page.getByRole('main'), 'Import backup').setInputFiles({
    name: 'synthetic-neptally.json',
    mimeType: 'application/json',
    buffer: Buffer.from(json, 'utf8'),
  })
}
