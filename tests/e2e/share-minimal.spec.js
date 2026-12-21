import { expect } from '@playwright/test'
import { allocateCustom, deriveLedger, suggestTransfers } from '../../calculations.js'
import { formatMoney } from '../../language.js'
import { createEmptyDocument, validateDocument } from '../../storage.js'
import { action, appPath, dialog, field, navigate, quickSplit, storedDocument, storedRaw, test, testRow } from './support.js'

test('People opens contact creation on demand and closes after saving', async ({ page }) => {
  await page.goto(appPath)
  await navigate(page, 'People')
  const main = page.getByRole('main')
  const toggle = action(main, 'Add')
  await expect(field(main, 'New person')).toBeHidden()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await field(main, 'New person').fill('Synthetic contact')
  await action(main, 'Add person').click()
  await expect(field(main, 'New person')).toBeHidden()
  await expect(testRow(page.getByTestId('contacts'), 'Synthetic contact')).toBeVisible()
  await expect(page.getByText('Person added.', { exact: true })).toBeVisible()
  await expect(main.getByText('Saved groups', { exact: true })).toBeVisible()
})

test('Settlement shows transfers and sharing first, with advanced actions in More options', async ({ page }) => {
  await page.goto(appPath)
  const main = await quickSplit(page, ['Aster'])
  await field(main, 'Amount').fill('40.00')
  await field(main, 'Description').fill('Synthetic lunch')
  await action(main, 'Save & view settlement').click()
  await expect(page.getByTestId('outstanding-total')).toContainText('¥20.00')
  await expect(action(main, 'Share summary')).toBeVisible()
  await expect(action(main, 'Mark as paid')).toHaveClass(/button-soft/)
  await expect(action(main, 'Record repayment')).toBeHidden()
  await expect(page.getByTestId('balances')).toBeHidden()
  await main.getByText('More options', { exact: true }).click()
  await expect(action(main, 'Convert to session')).toBeVisible()
  await expect(action(main, 'Move to existing session')).toBeVisible()
  await expect(action(main, 'Record repayment')).toBeVisible()
  await expect(page.getByTestId('payments')).toBeVisible()
  await main.getByText('More options', { exact: true }).click()
  await action(main, 'Record partial payment').click()
  await field(dialog(page), 'Amount').fill('5.00')
  await action(dialog(page), 'Confirm').click()
  await expect(page.getByTestId('outstanding-total')).toContainText('¥15.00')
  await expect(action(main, 'Undo last repayment')).toBeVisible()
  const prefs = (await storedDocument(page)).preferences
  await action(main, 'Share summary').click()
  const share = dialog(page)
  await field(share, 'Format').selectOption('visual')
  const card = share.getByTestId('visual-share-card')
  await expect(card).toContainText('Synthetic lunch')
  await expect(card).toContainText('¥15.00')
  await expect(card.getByRole('button')).toHaveCount(0)
  await field(share, 'Share language').selectOption('th')
  await field(share, 'Share theme').selectOption('dark')
  await expect(card).toHaveAttribute('lang', 'th')
  await expect(card).toHaveAttribute('data-share-theme', 'dark')
  await expect(card).toContainText('ยอดที่ยังต้องโอน')
  expect((await storedDocument(page)).preferences).toEqual(prefs)
  await action(share, 'Close').click()
  await action(main, 'Mark as paid').click()
  await action(dialog(page), 'Confirm').click()
  await expect(action(main, 'Complete session')).toBeEnabled()
  await expect(page.getByTestId('outstanding-total')).toContainText('¥0.00')
  await action(main, 'Share summary').click()
  await field(share, 'Format').selectOption('visual')
  await expect(card).toContainText('All settled')
  await expect(card.locator('.visual-transfer')).toHaveCount(0)
})

test('Visual shows every THB transfer with full names, and copied text matches its independently localized preview', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async value => { window.copiedSummary = value } },
  }))
  await page.goto(appPath)
  const stamp = '2026-11-30T10:00:00.000Z'
  const date = '2026-11-30'
  const data = createEmptyDocument({ now: stamp, selfPersonId: 'owner', theme: 'dark', language: 'en' })
  data.people[0].name = 'Synthetic bill payer with a long English name'
  for (let number = 1; number <= 12; number++) {
    data.people.push({ id: `person-${number}`, name: number % 2
      ? `ผู้เข้าร่วมทดสอบชื่อยาวสำหรับการแชร์หมายเลข${number}`
      : `Synthetic Test Participant With a Long English Name ${number} <em>`,
    archived: false, createdAt: stamp, updatedAt: stamp })
  }
  const shares = Object.fromEntries(data.people.slice(1).map((person, index) => [person.id, 1000 + index]))
  const totalMinor = Object.values(shares).reduce((sum, minor) => sum + minor, 0)
  const session = { id: 'shared', kind: 'session', name: 'Synthetic group trip', eventDate: date, status: 'open',
    currency: 'THB', currencyLockedAt: stamp, createdAt: stamp, updatedAt: stamp, completedAt: null,
    memberIds: data.people.map(person => person.id), inactiveIds: [], payments: [],
    expenses: [{ id: 'expense', description: 'Synthetic unequal bill', expenseDate: date, totalMinor, payerId: 'owner',
      method: 'custom', allocation: allocateCustom(totalMinor, shares), policyId: 'ceil-v1', acknowledgement: null,
      createdAt: stamp, updatedAt: stamp }] }
  data.sessions.push(session)
  await page.evaluate(doc => localStorage.setItem('neptally:data', JSON.stringify(doc)), validateDocument(data))
  await page.goto(`${appPath}#settle/shared`)
  await page.reload()
  const main = page.getByRole('main')
  const original = await storedRaw(page)
  await action(main, 'Share summary').click()
  const share = dialog(page)
  await expect(field(share, 'Share theme')).toBeHidden()
  await expect(field(share, 'Share language')).toHaveValue('en')
  await field(share, 'Format').selectOption('visual')
  await field(share, 'Share theme').selectOption('light')
  await field(share, 'Share language').selectOption('th')
  const card = share.getByTestId('visual-share-card')
  await expect(card).toContainText('13 คน · 1 รายการ · THB')
  await expect(card).not.toContainText(/equally|แบ่งเท่ากัน/i)
  await expect(share.getByText(/แคปหน้าจอ/)).toBeVisible()
  await expect(card.getByText(/แคปหน้าจอ/)).toHaveCount(0)
  const rows = card.locator('.visual-transfer')
  const all = suggestTransfers(deriveLedger(session))
  await expect(rows).toHaveCount(all.length)
  for (const [index, entry] of all.entries()) {
    const names = rows.nth(index).locator('strong')
    await expect(names).toHaveText([data.people.find(person => person.id === entry.fromId).name, data.people[0].name])
    await expect(rows.nth(index)).toContainText(formatMoney(entry.amountMinor, session.currency))
  }
  await expect(card.locator('em')).toHaveCount(0)
  await expect(action(share, 'Copy summary')).toBeHidden()
  expect(await card.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true)
  await field(share, 'Format').selectOption('detailed')
  const preview = field(share, 'Preview')
  await expect(preview).toHaveValue(/1\. Synthetic unequal bill[\s\S]*THB[\s\S]*ใครต้องโอนให้ใคร/)
  const breakdown = share.getByLabel('Include spending breakdown')
  await expect(breakdown).not.toBeChecked()
  await expect(preview).not.toHaveValue(/สรุปค่าใช้จ่าย/)
  await breakdown.check()
  await expect(preview).toHaveValue(/สรุปค่าใช้จ่าย[\s\S]*ออกเงินไป[\s\S]*ส่วนของตัวเอง/)
  const expectedDetail = await preview.inputValue()
  await action(share, 'Copy summary').click()
  await expect.poll(() => page.evaluate(() => window.copiedSummary)).toBe(expectedDetail)
  await expect(action(share, 'Copied!')).toBeVisible()
  await action(share, 'Close').click()
  await action(main, 'Share summary').click()
  await expect(field(share, 'Share theme')).toBeHidden()
  await expect(field(share, 'Share language')).toHaveValue('en')
  await expect(field(share, 'Format')).toHaveValue('simple')
  await expect(preview).toHaveValue(/Who pays whom\?/)
  const expectedSimple = await preview.inputValue()
  await action(share, 'Copy summary').click()
  await expect.poll(() => page.evaluate(() => window.copiedSummary)).toBe(expectedSimple)
  await expect(action(share, 'Copied!')).toBeVisible()
  expect(await storedRaw(page)).toBe(original)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})
