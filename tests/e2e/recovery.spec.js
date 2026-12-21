import { expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import {
  action, appPath, dialog, downloadBackup, enterExpense, field, navigate, onlySession, quickSplit,
  storageKey, storedDocument, storedRaw, test, uploadBackup,
} from './support.js'

test('C12 exports a full backup and validates a confirmed replacement', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(appPath)
  const main = await quickSplit(page, ['Aster'])
  await enterExpense(main, { description: 'Import-safe synthetic bill', amount: '44.20' })
  await action(main, 'Save & view settlement').click()
  const original = await onlySession(page)
  await navigate(page, 'Settings')
  const backup = await downloadBackup(page, main)
  expect(backup).toMatchObject({ schemaVersion: 2, sessions: [original] })
  expect(backup.people).toHaveLength(2)
  expect(backup).toHaveProperty('drafts')
  expect(backup).toHaveProperty('groups')
  expect(backup).toHaveProperty('preferences')
  await main.getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '฿ THB' }).click()
  expect((await storedDocument(page)).preferences.defaultCurrency).toBe('THB')
  const current = await storedRaw(page)

  for (const fixture of [
    '{ malformed',
    JSON.stringify({ ...backup, schemaVersion: 700 }),
    JSON.stringify({ ...backup, people: [...backup.people, backup.people[0]] }),
    JSON.stringify({ ...backup, sessions: [{ ...original, memberIds: ['unknown-member'] }] }),
    JSON.stringify({
      ...backup,
      sessions: [{
        ...original,
        expenses: [{ ...original.expenses[0], totalMinor: Number.MAX_SAFE_INTEGER + 1 }],
      }],
    }),
  ]) {
    await uploadBackup(page, fixture)
    await expect(page.getByText(/invalid|unsupported|could not|couldn't|restore failed/i).first()).toBeVisible()
    expect(await storedRaw(page)).toBe(current)
    const modal = dialog(page)
    if (await modal.isVisible()) await modal.getByRole('button').first().click()
  }

  await uploadBackup(page, JSON.stringify(backup))
  const modal = dialog(page)
  await expect(modal).toContainText(/replace|restore/i)
  await expect(modal).toContainText(/\b1\b/)
  await expect(action(modal, /backup|export/i)).toBeVisible()
  await action(modal, 'Cancel').click()
  expect(await storedRaw(page)).toBe(current)

  const incoming = structuredClone(backup)
  incoming.sessions[0].name = 'Incoming conflict'
  incoming.sessions.push({ ...original, id: 'synthetic-other', name: 'Other device bill',
    expenses: original.expenses.map(expense => ({ ...expense, id: 'synthetic-other-expense' })) })
  incoming.sessions.push({ ...original, id: 'synthetic-excluded', name: 'Excluded bill',
    expenses: original.expenses.map(expense => ({ ...expense, id: 'synthetic-excluded-expense' })) })
  await uploadBackup(page, JSON.stringify(incoming))
  await expect(modal.getByTestId('merge-sessions')).toContainText('Conflicting session')
  await expect(field(modal, 'Session conflict choice')).toHaveValue('current')
  await modal.getByRole('checkbox', { name: 'Include Excluded bill' }).uncheck()
  await page.screenshot({ path: info.outputPath('backup-merge.png') })
  await action(modal, 'Restore').click()
  await expect(modal).toBeHidden()
  const merged = await storedDocument(page)
  expect(merged.sessions.map(session => session.name)).toEqual([original.name, 'Other device bill'])
  expect(merged.preferences.defaultCurrency).toBe('THB')
  await navigate(page, 'Settings')
  await uploadBackup(page, JSON.stringify(backup))
  await field(modal, 'Import mode').selectOption('replace')
  await modal.getByRole('checkbox', { name: 'Replace current data?' }).check()
  await action(modal, 'Restore').click()
  await expect(modal).toBeHidden()
  const restored = await storedDocument(page)
  expect(restored.sessions).toEqual(backup.sessions)
  expect(restored.people).toEqual(backup.people)
  expect(restored.drafts).toEqual(backup.drafts)
  expect(restored.preferences).toEqual(backup.preferences)
})

for (const { label, payload } of [
  { label: 'corrupt', payload: '{ malformed neptally data' },
  { label: 'unsupported', payload: '{"schemaVersion":99,"revision":12}' },
]) {
  test(`C13 preserves ${label} stored bytes after startup`, async ({ page }) => {
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: storageKey, value: payload })
    await page.goto(appPath)
    const banner = page.getByTestId('storage-status')
    await expect(banner).toContainText(/unsupported|corrupt|damaged|recover|stored data/i)
    expect(await storedRaw(page)).toBe(payload)
    const waiting = page.waitForEvent('download')
    await action(banner, 'Download stored data').click()
    const download = await waiting
    expect(await readFile(await download.path(), 'utf8')).toBe(payload)
    expect(await storedRaw(page)).toBe(payload)
  })
}

test('C13 starts temporary work when storage access is denied and exports it', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Synthetic storage denial', 'SecurityError') },
    })
  })
  await page.goto(appPath)
  const banner = page.getByTestId('storage-status')
  await expect(banner).toContainText(/temporary|not saved|unsaved/i)
  await expect(banner).toContainText(/close|reload|lose|lost/i)
  const main = await quickSplit(page, ['Aster'])
  await enterExpense(main, { description: 'Temporary bill', amount: '1.25' })
  await action(main, 'Save & view settlement').click()
  const backup = await downloadBackup(page, banner)
  expect(backup).toMatchObject({
    schemaVersion: 2,
    sessions: [{ expenses: [{ description: 'Temporary bill', totalMinor: 125 }] }],
  })
})

test('C13 quota failure keeps the prior document and exports the pending work', async ({ page }) => {
  await page.addInitScript(key => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (storageName, data) {
      if (storageName === key && window.quotaFailure) {
        throw new DOMException('Synthetic quota failure', 'QuotaExceededError')
      }
      return setItem.call(this, storageName, data)
    }
  }, storageKey)
  await page.goto(appPath)
  await navigate(page, 'Settings')
  const main = page.getByRole('main')
  await main.getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '฿ THB' }).click()
  const prior = await storedRaw(page)
  expect(JSON.parse(prior).preferences.defaultCurrency).toBe('THB')
  await page.evaluate(() => { window.quotaFailure = true })
  await main.getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '¥ CNY' }).click()
  const banner = page.getByTestId('storage-status')
  await expect(banner).toContainText(/temporary|not saved|unsaved/i)
  expect(await storedRaw(page)).toBe(prior)
  const backup = await downloadBackup(page, banner)
  expect(backup.preferences.defaultCurrency).toBe('CNY')
  await page.evaluate(() => { window.quotaFailure = false })
  await main.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: backup.preferences.theme === 'dark' ? 'Light' : 'Dark' }).click()
  await expect(banner).toContainText(/temporary|not saved|unsaved/i)
  expect(await storedRaw(page)).toBe(prior)
  await page.reload()
  expect((await storedDocument(page)).preferences.defaultCurrency).toBe('THB')
})

test('C13 a stale tab cannot silently overwrite newer stored choices', async ({ context, page }) => {
  await page.goto(appPath)
  await navigate(page, 'Settings')
  await page.getByRole('main').getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '฿ THB' }).click()
  const second = await context.newPage()
  await second.goto(appPath)
  await navigate(second, 'Settings')
  await expect(second.getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '฿ THB' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('main').getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '¥ CNY' }).click()
  const latest = await storedRaw(page)
  const banner = second.getByTestId('storage-status')
  await expect(banner).toContainText(/another tab|stale|conflict|reload/i)
  const staleCurrency = second.getByRole('group', { name: 'Default currency' })
  await staleCurrency.getByRole('button', { name: '¥ CNY' }).click()
  await staleCurrency.getByRole('button', { name: '฿ THB' }).click()
  expect(await storedRaw(page)).toBe(latest)
  await second.reload()
  await expect(second.getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '¥ CNY' })).toHaveAttribute('aria-pressed', 'true')
})

test('C12 a restore preview cannot overwrite a tab that saves before confirmation', async ({ context, page }) => {
  await page.goto(appPath)
  await navigate(page, 'Settings')
  const main = page.getByRole('main')
  await main.getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '฿ THB' }).click()
  const backup = await downloadBackup(page, main)
  await uploadBackup(page, JSON.stringify(backup))
  const modal = dialog(page)
  await expect(modal).toBeVisible()

  const later = await context.newPage()
  await later.goto(appPath)
  await navigate(later, 'Settings')
  const laterMain = later.getByRole('main')
  await laterMain.getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '¥ CNY' }).click()
  const latest = await storedRaw(later)
  await field(modal, 'Import mode').selectOption('replace')
  await modal.getByRole('checkbox', { name: 'Replace current data?' }).check()
  await action(modal, 'Restore').click()
  await expect(modal).toContainText(/another tab|stale|conflict|reload/i)
  expect(await storedRaw(later)).toBe(latest)
})
