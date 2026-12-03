import { expect } from '@playwright/test'
import {
  action, appPath, backToSession, createSession, dialog, enterExpense, field, navigate, openSettlement,
  openMoreOptions, quickSplit, startSetup, test, testRow,
} from './support.js'

test.describe('mobile suggestion selection', () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 667 } })

  test('taps full suggestion rows for expenses, items, sessions and contacts', async ({ page }) => {
    await page.goto(appPath)
    const main = await createSession(page, ['Arden Longname'], 'Garden group')
    await action(main, 'Add expense').tap()
    await field(main, 'Description').fill('Garden dinner')
    await main.getByRole('radio', { name: 'By item' }).check()
    const item = main.getByRole('group', { name: 'Item 1', exact: true })
    await field(item, 'Item name').fill('ข้าวผัดทดสอบ')
    await field(item, 'Amount').fill('40')
    await action(main, 'Save').tap()
    await action(main, 'Add expense').tap()

    async function tapSuggestion(input, query, text, expected = text) {
      await input.fill(query)
      const option = page.getByRole('option', { name: text, exact: true })
      await expect(option).toBeVisible()
      await expect(input).toHaveValue(query)
      const height = await option.evaluate(row => row.getBoundingClientRect().height)
      expect(height).toBeGreaterThanOrEqual(44)
      await option.tap({ position: { x: 3, y: 12 } })
      await expect(input).toHaveValue(expected)
      await expect(option).toBeHidden()
    }

    await tapSuggestion(field(main, 'Description'), 'Garden', 'Garden dinner')
    await main.getByRole('radio', { name: 'By item' }).check()
    const itemName = field(item, 'Item name')
    await itemName.focus()
    await itemName.evaluate(control => {
      control.dispatchEvent(new CompositionEvent('compositionstart'))
      control.value = 'ข้าว'
      control.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'ข้าว', isComposing: true }))
    })
    await expect(item.getByRole('listbox')).toHaveCount(0)
    await itemName.dispatchEvent('compositionend')
    await expect(main.getByRole('option', { name: 'ข้าวผัดทดสอบ', exact: true })).toBeVisible()
    await tapSuggestion(itemName, 'ข้าว', 'ข้าวผัดทดสอบ')
    await action(main, 'Back').tap()
    await action(main, 'Back').tap()
    const card = main.getByRole('link', { name: /Resume draft.*Expense.*Garden/ })
    await expect(card).toBeVisible()
    await action(main, 'New Session').tap()
    await tapSuggestion(field(main, 'Session name'), 'Garden', 'Garden group')
    await tapSuggestion(field(main, 'New person'), 'Arden', 'Arden Longname')
    await expect(main.getByRole('checkbox', { name: 'Arden Longname', exact: true })).not.toBeChecked()
    await action(main, 'Add person').tap()
    await expect(main.getByRole('checkbox', { name: 'Arden Longname', exact: true })).toBeChecked()
  })
})

test('C14 keeps navigation and controls reachable at the approved viewport sizes', async ({ page }) => {
  await page.goto(appPath)
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ]) {
    await test.step(`${viewport.width} × ${viewport.height}`, async () => {
      await page.setViewportSize(viewport)
      const main = page.getByRole('main')
      await expect(action(main, 'Quick Split')).toBeVisible()
      await expect(action(main, 'New Session')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
      const nav = page.getByRole('navigation').filter({ hasText: /history/i })
      const navPosition = await nav.evaluate(node => getComputedStyle(node).position)
      if (viewport.width <= 390) {
        expect(navPosition).toBe('fixed')
        const bounds = await nav.boundingBox()
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height)
      }
      await navigate(page, 'People')
      await expect(main.getByRole('heading', { name: 'People', exact: true })).toBeVisible()
      await navigate(page, 'Home')
    })
  }
})

test.describe('mobile touch emulation', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 568 } })

  test('C14 long Thai lists retain an operable centered repayment dialog and keyboard focus', async ({ page }) => {
    await page.goto(appPath)
    const contacts = [
      'Aster', 'Beryl', 'Citrine', 'Dahlia', 'Elm', 'Fir',
      'ผู้เข้าร่วมทดสอบชื่อภาษาไทยยาวมากสำหรับหน้าจอโทรศัพท์',
    ]
    const main = await startSetup(page, 'Quick Split', contacts)
    await field(main, 'Currency').selectOption('THB')
    await enterExpense(main, { description: 'Mobile test expense', amount: '10.00', payer: 'Aster', beneficiaries: ['Dahlia'] })
    await action(main, 'Save & view settlement').tap()
    await openSettlement(main)
    await expect(page.getByTestId('outstanding-total')).toContainText('฿10.00')

    await openMoreOptions(main)
    const trigger = action(main, 'Record repayment')
    await trigger.tap()
    const modal = dialog(page)
    await expect(modal).toBeVisible()
    await expect(action(modal, 'Confirm')).toBeInViewport()
    await expect(action(modal, 'Cancel')).toBeInViewport()
    const bounds = await modal.boundingBox()
    expect(Math.abs(bounds.y + bounds.height / 2 - 284)).toBeLessThanOrEqual(32)
    expect(Math.abs(bounds.x + bounds.width / 2 - 160)).toBeLessThanOrEqual(16)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    expect(await modal.evaluate(node => node.contains(document.activeElement))).toBe(true)
    for (let index = 0; index < 8; index += 1) {
      await page.keyboard.press('Tab')
      expect(await modal.evaluate(node => node.contains(document.activeElement))).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(modal).toBeHidden()
    await expect(trigger).toBeFocused()
    await trigger.tap()
    await action(modal, 'Cancel').tap()
    await expect(modal).toBeHidden()
    await expect(trigger).toBeFocused()

    await backToSession(main)
    const expense = testRow(page.getByTestId('expenses'), 'Mobile test expense')
    await action(expense, 'More actions').tap()
    await action(expense, 'Edit').tap()
    await expect(field(main, 'Amount')).toHaveValue('10.00')
  })
})

test('C14 Escape closes an expense action menu and restores focus to its trigger', async ({ page }) => {
  await page.goto(appPath)
  const main = await createSession(page, ['Aster'])
  await action(main, 'Add expense').click()
  await enterExpense(main, { description: 'Expense with menu', amount: '10.00' })
  await action(main, 'Save').click()
  const row = testRow(page.getByTestId('expenses'), 'Expense with menu')
  const more = action(row, /^More actions\b/i)
  const remove = action(row, 'Delete')
  await expect(remove).toBeHidden()
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(remove).toBeVisible()
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await remove.focus()
  await page.keyboard.press('Escape')
  await expect(remove).toBeHidden()
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await expect(more).toBeFocused()
  await expect(dialog(page)).toBeHidden()
})

test('C15 renders user input as literal text and generates no browser errors', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const contact = '<em data-neptally-qa>ผู้ทดสอบ</em>'
  const description = '<b data-neptally-qa>บิลทดสอบ</b>'
  await page.goto(appPath)
  const main = await quickSplit(page, [contact])
  await expect(main).toContainText(contact)
  await enterExpense(main, { description, amount: '88.00' })
  await action(main, 'Save & view settlement').click()
  await openSettlement(main)
  await expect(main).toContainText(contact)
  await expect(page.locator('[data-neptally-qa]')).toHaveCount(0)
  await backToSession(main)
  await expect(main).toContainText(description)
  await page.reload()
  await expect(main).toContainText(description)
  await expect(page.locator('[data-neptally-qa]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('clipboard rejection offers a selectable summary with outstanding amounts', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new DOMException('Synthetic clipboard denial', 'NotAllowedError')) },
    })
  })
  await page.goto(appPath)
  const main = await quickSplit(page, ['Aster', 'Beryl'], 'Summary fixture')
  await enterExpense(main, { description: 'Summary expense', amount: '10.00', payer: 'Aster', beneficiaries: ['Beryl'] })
  await action(main, 'Save & view settlement').click()
  await openSettlement(main)
  await expect(testRow(page.getByTestId('transfers'), 'Beryl')).toContainText('Aster')
  await action(main, 'Share summary').click()
  const text = dialog(page).getByRole('textbox')
  await expect(text).toBeVisible()
  await expect(text).toHaveValue('Summary expense (Total 10.00 CNY)\n\nWho pays whom?\nBeryl → Aster · 10.00 CNY')
  await action(dialog(page), 'Copy summary').click()
  await expect(dialog(page).getByRole('status')).toContainText('Select and copy this summary.')
  await expect(text).toBeFocused()
})
