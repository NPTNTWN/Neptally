import { expect } from '@playwright/test'
import { allocateCustom } from '../../calculations.js'
import { createEmptyDocument, validateDocument } from '../../storage.js'
import { action, dialog, test } from './support.js'

test('share segments stay stable and export the full combined image', async ({ page }) => {
  test.setTimeout(60000)
  const now = '2026-12-01T10:00:00.000Z', date = '2026-12-01'
  const doc = createEmptyDocument({ selfPersonId: 'owner', now, language: 'en', theme: 'light' })
  for (let i = 1; i <= 12; i++) doc.people.push({ id: `p${i}`, name: `Synthetic participant ${i} long name`, archived: false, createdAt: now, updatedAt: now })
  const shares = Object.fromEntries(doc.people.slice(1).map(person => [person.id, 1000]))
  doc.sessions.push({ id: 'trip', kind: 'session', name: 'Synthetic trip', eventDate: date, status: 'open', currency: 'THB', currencyLockedAt: now,
    createdAt: now, updatedAt: now, completedAt: null, memberIds: doc.people.map(person => person.id), inactiveIds: [], payments: [],
    expenses: [{ id: 'meal', description: 'Dinner', expenseDate: date, totalMinor: 12000, payerId: 'owner', method: 'custom',
      allocation: allocateCustom(12000, shares), policyId: 'ceil-v1', acknowledgement: null, createdAt: now, updatedAt: now }] })
  await page.addInitScript(() => {
    window.drawnText = []
    window.drawnImages = []
    const original = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) { window.drawnText.push({ text: String(text), x: args[0], y: args[1], align: this.textAlign }); return original.call(this, text, ...args) }
    const drawImage = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) { window.drawnImages.push(image.src); return drawImage.call(this, image, ...args) }
  })
  await page.goto('/neptally/')
  await page.evaluate(data => localStorage.setItem('neptally:data', JSON.stringify(data)), validateDocument(doc))
  await page.goto('/neptally/#settle/trip'); await page.reload()
  for (const width of [1024, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 800 })
    await action(page.getByRole('main'), 'Share summary').click()
    const share = dialog(page)
    const top = (await share.boundingBox()).y
    await expect(action(share, 'Simple')).toHaveAttribute('aria-pressed', 'true')
    await action(share, 'Detailed').click()
    await expect(share.getByLabel('Include spending breakdown')).toBeVisible()
    await action(share, 'Visual').click()
    for (const [name, mode] of [['Settlement', 'settlement'], ['Spending', 'spending'], ['Both', 'both']]) {
      await action(share, name).click()
      await expect(share.getByTestId('visual-share-card')).toHaveAttribute('data-visual-mode', mode)
      expect(Math.abs((await share.boundingBox()).y - top)).toBeLessThan(2)
    }
    if (width === 1024) {
      const lightDownload = page.waitForEvent('download')
      await action(share, 'Save image').click()
      expect(await (await lightDownload).failure()).toBeNull()
      expect(await page.evaluate(() => window.drawnText.some(item => item.text === 'Outstanding total'))).toBe(true)
    }
    await action(share, 'Dark').click()
    await action(share, 'ไทย').click()
    await expect(share.getByTestId('visual-share-card')).toContainText('ยอดที่ยังต้องโอน')
    await expect(share.getByTestId('visual-share-card')).toContainText('ส่วนของตัวเอง')
    expect(await share.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (width === 320) {
      const downloading = page.waitForEvent('download')
      await action(share, 'Save image').click()
      const file = await downloading
      expect((await file.failure())).toBeNull()
      const records = await page.evaluate(() => ({ text: window.drawnText, images: window.drawnImages }))
      const drawn = records.text.map(item => item.text).join(' ')
      expect(drawn).toContain('Synthetic participant 12')
      expect(drawn).toContain('ส่วนของตัวเอง')
      expect(records.images.some(src => src.startsWith('data:image/svg+xml;base64,'))).toBe(true)
      const label = records.text.find(item => item.text === 'ยอดที่ยังต้องโอน')
      const amount = records.text.find(item => item.text === '฿120.00' && item.x === label.x && item.y > label.y)
      expect(label.align).toBe('left')
      expect(amount.align).toBe('left')
    }
    await action(share, 'Close').click()
  }
})
