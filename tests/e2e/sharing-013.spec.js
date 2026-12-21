import { expect } from '@playwright/test'
import { action, dialog, field, quickSplit, test } from './support.js'

test('share actions provide image export and editing from settlement', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/neptally/')
  const main = await quickSplit(page, ['Aster'])
  await field(main, 'Amount').fill('40.00')
  await field(main, 'Description').fill('Synthetic lunch')
  await action(main, 'Save & view settlement').click()
  await expect(action(main, 'Edit bill')).toBeVisible()
  await page.screenshot({ path: info.outputPath('settlement-en-light.png') })
  await action(main, 'Share summary').click()
  const share = dialog(page)
  await field(share, 'Format').selectOption('detailed')
  await expect(field(share, 'Preview')).not.toHaveValue(/Individual shares|Recorded payments/)
  await field(share, 'Format').selectOption('visual')
  await expect(action(share, 'Settlement summary')).toHaveAttribute('aria-pressed', 'true')
  await expect(action(share, 'Save image')).toBeVisible()
  await expect(action(share, 'Copy image')).toBeVisible()
  await page.screenshot({ path: info.outputPath('visual-en-light.png') })
})

import { readFile } from 'node:fs/promises'
import { allocateCustom } from '../../calculations.js'
import { createEmptyDocument, validateDocument } from '../../storage.js'

function longFixture() {
  const now = '2026-12-01T10:00:00.000Z', date = '2026-12-01'
  const doc = createEmptyDocument({ selfPersonId: 'owner', now, language: 'en', theme: 'light' })
  doc.people[0].name = 'Synthetic payer'
  for (let i = 1; i <= 12; i++) doc.people.push({ id: 'p' + i, name: `Synthetic participant number ${i} with a very long name`, archived: false, createdAt: now, updatedAt: now })
  const shares = Object.fromEntries(doc.people.slice(1).map(person => [person.id, 1000]))
  doc.sessions.push({ id: 'trip', kind: 'session', name: 'Synthetic trip', eventDate: date, status: 'open', currency: 'THB', currencyLockedAt: now,
    createdAt: now, updatedAt: now, completedAt: null, memberIds: doc.people.map(person => person.id), inactiveIds: [],
    expenses: [{ id: 'meal', description: 'Synthetic dinner', expenseDate: date, totalMinor: 12000, payerId: 'owner', method: 'custom',
      allocation: allocateCustom(12000, shares), policyId: 'ceil-v1', acknowledgement: null, createdAt: now, updatedAt: now }],
    payments: [{ id: 'repayment', fromId: 'p1', toId: 'owner', amountMinor: 100, paymentDate: date, createdAt: now }] })
  return validateDocument(doc)
}

test('long PNG includes every transfer, supports copy and download, and falls back safely', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => {
    window.drawnText = []
    const original = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) { window.drawnText.push(String(text)); return original.call(this, text, ...args) }
    window.ClipboardItem = class { constructor(data) { this.data = data } }
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      write: async items => { if (window.rejectImage) throw new Error('denied'); window.imageBlob = await items[0].data['image/png'] },
      writeText: async text => { window.copiedText = text },
    } })
  })
  await page.goto('/neptally/')
  await page.evaluate(doc => localStorage.setItem('neptally:data', JSON.stringify(doc)), longFixture())
  await page.goto('/neptally/#settle/trip'); await page.reload()
  const main = page.getByRole('main')
  await expect(action(main, 'Manage expenses')).toBeVisible()
  await action(main, 'Share summary').click()
  const share = dialog(page)
  await field(share, 'Format').selectOption('detailed')
  const preview = field(share, 'Preview')
  await expect(preview).toHaveValue(/Synthetic dinner[\s\S]*Synthetic participant/)
  await expect(preview).not.toHaveValue(/Individual shares|Recorded payments|Rounding credit/)
  const copyBox = await action(share, 'Copy summary').boundingBox()
  await action(share, 'Copy summary').click()
  await expect(action(share, 'Copied!')).toBeVisible()
  const copiedBox = await action(share, 'Copied!').boundingBox()
  expect(copiedBox.width).toBe(copyBox.width)
  expect(copiedBox.height).toBe(copyBox.height)
  await expect.poll(() => page.evaluate(() => window.copiedText)).toContain('Synthetic dinner')
  await expect(action(share, 'Copy summary')).toBeVisible({ timeout: 4000 })
  await field(share, 'Format').selectOption('visual')
  const card = share.getByTestId('visual-share-card')
  await expect(card.locator('.visual-transfer')).toHaveCount(12)
  await action(share, 'Spending summary').click()
  await expect(card.locator('.visual-transfer')).toHaveCount(0)
  await expect(card.locator('.visual-spending tbody tr')).toHaveCount(13)
  await expect(card.locator('tfoot')).toContainText('฿120.00')
  await page.evaluate(() => { window.drawnText = [] })
  const spendingDownloadPromise = page.waitForEvent('download')
  await action(share, 'Save image').click()
  const spendingDownload = await spendingDownloadPromise
  expect((await readFile(await spendingDownload.path())).readUInt32BE(20)).toBeGreaterThan(1200)
  expect(await page.evaluate(() => window.drawnText.join(' '))).not.toContain('Who pays whom?')
  await action(share, 'Both').click()
  await expect(card.locator('.visual-transfer')).toHaveCount(12)
  await expect(card.locator('.visual-spending tbody tr')).toHaveCount(13)
  const lightDownloadPromise = page.waitForEvent('download')
  await action(share, 'Save image').click()
  const lightDownload = await lightDownloadPromise
  await lightDownload.saveAs(info.outputPath('light-summary.png'))
  const lightPng = await readFile(await lightDownload.path())
  expect(lightPng.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))).toBe(true)
  expect(await page.evaluate(() => window.drawnText.join(' '))).toContain('Outstanding total')
  await field(share, 'Share theme').selectOption('dark')
  await field(share, 'Share language').selectOption('th')
  await expect(share.getByTestId('visual-transfers').locator('li')).toHaveCount(12)
  await expect(card).toHaveAttribute('data-share-theme', 'dark')
  await expect(card).toHaveAttribute('lang', 'th')
  await page.screenshot({ path: info.outputPath('share-th-dark.png') })
  const sizes = await share.locator('.share-image-actions button').evaluateAll(items => items.map(item => item.getBoundingClientRect().width))
  expect(Math.abs(sizes[0] - sizes[1])).toBeLessThan(1)
  const downloadPromise = page.waitForEvent('download')
  await action(share, 'Save image').click()
  const download = await downloadPromise
  await download.saveAs(info.outputPath('long-summary.png'))
  const png = await readFile(await download.path())
  expect(png.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))).toBe(true)
  expect(png.equals(lightPng)).toBe(false)
  expect(png.readUInt32BE(16)).toBe(1200)
  expect(png.readUInt32BE(20)).toBeGreaterThan(2000)
  expect(png.subarray(-8, -4).toString()).toBe('IEND')
  expect(await page.evaluate(() => window.drawnText.join(' '))).toContain('Synthetic participant number 12')
  expect(await page.evaluate(() => window.drawnText.join(' '))).toContain('ยอดที่ยังต้องโอน')
  expect(await page.evaluate(() => window.drawnText.join(' '))).toContain('ส่วนของตัวเอง')
  await action(share, 'Copy image').click()
  await expect(action(share, 'Copied!')).toBeVisible({ timeout: 20000 })
  expect(await page.evaluate(() => window.imageBlob.type)).toBe('image/png')
  await expect(action(share, 'Copy image')).toBeVisible({ timeout: 4000 })
  await page.evaluate(() => { window.rejectImage = true })
  await action(share, 'Copy image').click()
  await expect(share.getByRole('status')).toContainText(/Could not copy/)
  await expect(action(share, 'Save image')).toBeVisible()
  await expect(action(share, 'Copied!')).toHaveCount(0)
  await action(share, 'Close').click()
  await action(main, 'Manage expenses').click()
  await expect(main.getByTestId('expenses')).toContainText('Synthetic dinner')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('neptally:data')))
  expect(saved.sessions[0].payments).toHaveLength(1)
})

test('editing a bill retains partial repayments and recalculates settlement', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/neptally/')
  const main = await quickSplit(page, ['Aster'])
  await field(main, 'Amount').fill('40.00')
  await field(main, 'Description').fill('Synthetic edit')
  await action(main, 'Save & view settlement').click()
  await action(main, 'Record partial payment').click()
  await field(dialog(page), 'Amount').fill('5.00')
  await action(dialog(page), 'Confirm').click()
  await expect(page.getByTestId('outstanding-total')).toContainText('¥15.00')
  await action(main, 'Edit bill').click()
  await field(main, 'Amount').fill('60.00')
  await action(main, 'Save').click()
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('neptally:data')))
  expect(stored.sessions[0].payments).toHaveLength(1)
  expect(stored.sessions[0].payments[0].amountMinor).toBe(500)
  await action(main, 'Settle').click()
  await expect(page.getByTestId('outstanding-total')).toContainText('¥25.00')
})

test('Thai sharing reports copy success and gives an image fallback', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.textCopied = value } } })
  })
  await page.goto('/neptally/')
  const fixture = longFixture()
  fixture.preferences.language = 'th'; fixture.preferences.theme = 'dark'
  await page.evaluate(doc => localStorage.setItem('neptally:data', JSON.stringify(doc)), fixture)
  await page.goto('/neptally/#settle/trip'); await page.reload()
  await action(page.getByRole('main'), 'แชร์ยอด').click()
  const share = dialog(page)
  await field(share, 'รูปแบบ').selectOption('detailed')
  await expect(field(share, 'ตัวอย่าง')).not.toHaveValue(/ยอดของแต่ละคนหลังคิดส่วนต่าง|ประวัติการจ่ายคืน/)
  await action(share, 'คัดลอกสรุปยอด').click()
  await expect(action(share, 'คัดลอกแล้ว')).toBeVisible()
  await field(share, 'รูปแบบ').selectOption('visual')
  await page.screenshot({ path: info.outputPath('thai-ui-visual.png') })
  await action(share, 'คัดลอกภาพ').click()
  await expect(share.getByRole('status')).toContainText('คัดลอกภาพไม่ได้')
  await expect(action(share, 'บันทึกภาพ')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
