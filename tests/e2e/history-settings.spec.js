import { expect } from '@playwright/test'
import { allocateEqual } from '../../calculations.js'
import { createEmptyDocument } from '../../storage.js'
import { test } from './support.js'

const stamp = '2026-11-30T09:30:00.000Z'
function fixture() {
  const doc = createEmptyDocument({ selfPersonId: 'owner', now: stamp })
  doc.people.push({ id: 'friend', name: 'Friend', archived: false, createdAt: stamp, updatedAt: stamp })
  const members = ['owner', 'friend']
  const expense = { id: 'expense', description: 'Dinner', expenseDate: '2026-11-30', totalMinor: 1000, payerId: 'owner', method: 'equal', allocation: allocateEqual(1000, members), policyId: 'ceil-v1', acknowledgement: null, createdAt: stamp, updatedAt: stamp }
  const common = { currency: 'CNY', currencyLockedAt: stamp, eventDate: '2026-11-30', createdAt: stamp, updatedAt: stamp, completedAt: null, status: 'open', memberIds: members, inactiveIds: [], payments: [] }
  doc.sessions.push({ ...common, id: 'bill', kind: 'quick', name: 'Dinner bill', payments: [], expenses: [expense] }, { ...common, id: 'group', kind: 'session', name: 'Trip', payments: [], expenses: [{ ...expense, id: 'expense2' }] })
  return doc
}
async function load(page) {
  await page.goto('/neptally/')
  await page.evaluate(data => localStorage.setItem('neptally:data', JSON.stringify(data)), fixture())
  await page.goto('/neptally/#history')
  await page.reload()
}

test('history menu opens a bill deletion summary without navigating', async ({ page }) => {
  await load(page)
  const row = page.getByTestId('history-sessions').locator('li').filter({ hasText: 'Dinner bill' })
  await row.getByRole('button', { name: 'More actions' }).click()
  await expect(page).toHaveURL(/#history/)
  await row.getByRole('button', { name: 'Delete bill' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Delete this bill?' })).toBeVisible()
  await expect(dialog).toContainText('Dinner bill')
  await expect(dialog).toContainText('Outstanding total')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
})

test('settings preferences are two-option controls', async ({ page }) => {
  await page.goto('/neptally/#settings')
  await expect(page.getByRole('group', { name: 'Appearance' }).getByRole('button')).toHaveCount(2)
  await page.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')
})

test('delete confirmations preserve unrelated records and cancel safely', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 700 })
  const doc = fixture()
  doc.drafts.bySessionId.group = { mode: 'new', description: 'Pending', expenseDate: '2026-11-30', payerId: 'owner', method: 'equal', amount: '', beneficiaryIds: ['owner', 'friend'], customAmounts: {}, items: [] }
  doc.sessions[1].payments.push({ id: 'payment', fromId: 'friend', toId: 'owner', amountMinor: 100, paymentDate: '2026-11-30', createdAt: stamp })
  await page.goto('/neptally/')
  await page.evaluate(data => localStorage.setItem('neptally:data', JSON.stringify(data)), doc)
  await page.goto('/neptally/#history')
  await page.reload()
  const row = name => page.getByTestId('history-sessions').locator('li').filter({ hasText: name })
  await row('Dinner bill').getByRole('button', { name: 'More actions' }).click()
  await page.screenshot({ path: testInfo.outputPath('history-menu.png') })
  await row('Dinner bill').getByRole('button', { name: 'Delete bill' }).click()
  await page.screenshot({ path: testInfo.outputPath('delete-bill.png') })
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('neptally:data')))).sessions).toHaveLength(2)
  await row('Trip').getByRole('button', { name: 'More actions' }).click()
  await row('Trip').getByRole('button', { name: 'Delete group' }).click()
  const modal = page.getByRole('dialog')
  await expect(modal).toContainText('Repayments: 1 · Drafts: 1')
  await expect(modal).toContainText('¥4.00')
  await page.screenshot({ path: testInfo.outputPath('delete-group.png') })
  await modal.getByRole('button', { name: 'Delete group' }).click()
  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('neptally:data')))
  expect(saved.sessions.map(item => item.id)).toEqual(['bill'])
  expect(saved.people).toHaveLength(2)
  expect(saved.drafts.bySessionId).not.toHaveProperty('group')
  await row('Dinner bill').getByRole('button', { name: 'More actions' }).click()
  await row('Dinner bill').getByRole('button', { name: 'Delete bill' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete bill' }).click()
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('neptally:data')))
  expect(saved.sessions).toHaveLength(0)
  expect(saved.people).toHaveLength(2)
})

test('completed records retain edit and delete restrictions', async ({ page }) => {
  const doc = fixture()
  for (const session of doc.sessions) {
    session.status = 'completed'; session.completedAt = stamp
    session.payments.push({ id: 'pay-' + session.id, fromId: 'friend', toId: 'owner', amountMinor: 500, paymentDate: '2026-11-30', createdAt: stamp })
  }
  await page.goto('/neptally/')
  await page.evaluate(data => localStorage.setItem('neptally:data', JSON.stringify(data)), doc)
  await page.goto('/neptally/#history'); await page.reload()
  await page.getByRole('button', { name: 'Completed', exact: true }).click()
  const rows = page.getByTestId('history-sessions').locator('li')
  await expect(rows).toHaveCount(2)
  const bill = rows.filter({ hasText: 'Dinner bill' })
  await bill.getByRole('button', { name: 'More actions' }).click()
  await expect(bill.getByRole('button', { name: 'Edit bill' })).toBeDisabled()
  await expect(bill.getByRole('button', { name: 'Delete bill' })).toBeDisabled()
  await bill.getByRole('button', { name: 'More actions' }).press('Escape')
  const group = rows.filter({ hasText: 'Trip' })
  await group.getByRole('button', { name: 'More actions' }).click()
  await expect(group.getByRole('button', { name: 'Edit group' })).toBeEnabled()
  await expect(group.getByRole('button', { name: 'Delete group' })).toBeDisabled()
})

test('settings and Help Center stay synchronized across themes and languages', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await load(page)
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.screenshot({ path: testInfo.outputPath('settings-en-light.png') })
  await page.getByRole('group', { name: 'Default currency' }).getByRole('button', { name: '฿ THB' }).click()
  await page.getByRole('button', { name: 'Theme', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')
  await page.screenshot({ path: testInfo.outputPath('settings-en-dark.png') })
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await expect(page.getByRole('group', { name: 'ภาษา' }).getByRole('button', { name: 'ไทย' })).toHaveAttribute('aria-pressed', 'true')
  await page.screenshot({ path: testInfo.outputPath('settings-th-dark.png') })
  await page.getByRole('button', { name: 'ธีม', exact: true }).click()
  await page.screenshot({ path: testInfo.outputPath('settings-th-light.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.reload()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('neptally:data')))
  expect(saved.preferences.defaultCurrency).toBe('THB')
  expect(saved.sessions.every(session => session.currency === 'CNY')).toBe(true)
  await page.getByRole('link', { name: 'ศูนย์ช่วยเหลือ' }).click()
  await page.screenshot({ path: testInfo.outputPath('help-comparison.png') })
})



test('history edit actions use existing guards and filters', async ({ page }) => {
  const doc = fixture()
  doc.drafts.bySessionId.bill = { mode: 'new', description: 'Keep this draft', expenseDate: '2026-11-30', payerId: 'owner', method: 'equal', amount: '', beneficiaryIds: ['owner', 'friend'], customAmounts: {}, items: [] }
  await page.goto('/neptally/')
  await page.evaluate(data => localStorage.setItem('neptally:data', JSON.stringify(data)), doc)
  await page.goto('/neptally/#history'); await page.reload()
  await page.getByRole('button', { name: 'Active', exact: true }).click()
  const row = page.getByTestId('history-sessions').locator('li').filter({ hasText: 'Dinner bill' })
  await row.getByRole('button', { name: 'More actions' }).click()
  await row.getByRole('button', { name: 'Edit bill' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('neptally:data')))).drafts.bySessionId.bill.description).toBe('Keep this draft')
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  const group = page.getByTestId('history-sessions').locator('li').filter({ hasText: 'Trip' })
  await group.getByRole('button', { name: 'More actions' }).click()
  await group.getByRole('button', { name: 'Edit group' }).click()
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Session name' })).toHaveValue('Trip')
})

test('Thai dark deletion summary avoids zero counts and keeps payment warning', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 700 })
  const doc = fixture()
  doc.preferences.language = 'th'; doc.preferences.theme = 'dark'
  await page.goto('/neptally/')
  await page.evaluate(data => localStorage.setItem('neptally:data', JSON.stringify(data)), doc)
  await page.goto('/neptally/#history'); await page.reload()
  const row = page.getByTestId('history-sessions').locator('li').filter({ hasText: 'Dinner bill' })
  await row.getByRole('button', { name: 'ตัวเลือกเพิ่มเติม' }).click()
  await row.getByRole('button', { name: 'ลบบิล' }).click()
  const modal = page.getByRole('dialog')
  await expect(modal).toContainText('ยอดที่ยังค้างไม่ได้ถือว่าจ่ายแล้ว')
  await expect(modal).not.toContainText('บันทึกการจ่ายคืน: 0')
  await page.screenshot({ path: testInfo.outputPath('delete-th-dark.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
