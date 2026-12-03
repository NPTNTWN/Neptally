import { expect } from '@playwright/test'
import { action, appPath, createSession, dialog, field, openMoreOptions, quickSplit, storedDocument, test } from './support.js'

test.use({ hasTouch: true, viewport: { width: 320, height: 568 } })

test('suggestion taps consume the click without moving fields or submitting a duplicate', async ({ page }) => {
  await page.goto(appPath)
  const main = await quickSplit(page, ['Aster'])
  await field(main, 'Amount').fill('12.50')
  await field(main, 'Description').fill('Garden lunch')
  await action(main, 'Save & view settlement').click()
  await action(main, 'Back').click()
  await action(main, 'Quick Split').click()
  await main.getByRole('group', { name: /joining/i }).getByRole('checkbox', { name: 'Aster', exact: true }).check()
  await field(main, 'Amount').fill('12.50')
  const description = field(main, 'Description')
  await description.focus()
  const date = field(main, 'Date')
  const before = await date.evaluate(control => control.getBoundingClientRect().top + scrollY)
  await description.fill('Garden')
  const suggestion = main.getByRole('option', { name: 'Garden lunch', exact: true })
  await expect(suggestion).toBeVisible()
  await expect(main.getByRole('listbox')).toHaveAccessibleName('Recent descriptions')
  expect(await date.evaluate(control => control.getBoundingClientRect().top + scrollY)).toBeCloseTo(before, 0)
  await description.evaluate(control => {
    Object.defineProperty(visualViewport, 'height', { configurable: true, value: control.getBoundingClientRect().bottom + 8 });
    visualViewport.dispatchEvent(new Event('resize'));
  })
  await expect(main.locator('.suggestions-popup:visible')).toHaveClass(/above/)
  await page.evaluate(() => { delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize')) })
  await description.press('Enter')
  await expect(description).toHaveValue('Garden')
  await expect(suggestion).toBeVisible()
  await page.evaluate(() => {
    window.selectionEvents = [];
    for (const type of ['click', 'submit']) document.addEventListener(type, event => {
      window.selectionEvents.push([type, Boolean(event.target.closest('[role="option"]'))]);
    }, true);
  })
  await suggestion.tap({ position: { x: 10, y: 22 } })
  await expect(description).toHaveValue('Garden lunch')
  await expect(suggestion).toBeHidden()
  await expect(date).not.toBeFocused()
  expect(await page.evaluate(() => window.selectionEvents)).toEqual([['click', true]])
  await expect(dialog(page)).toBeHidden()
  expect((await storedDocument(page)).sessions).toHaveLength(1)
  expect(await date.evaluate(control => control.getBoundingClientRect().top + scrollY)).toBeCloseTo(before, 0)
  await description.fill('Garden')
  await expect(suggestion).toBeVisible()
  await field(main, 'Amount').tap()
  await expect(suggestion).toBeHidden()
  await description.fill('  GARDEN LUNCH  ')
  await expect(main.getByRole('listbox')).toHaveCount(0)
  await action(main, 'Save & view settlement').click()
  await expect(dialog(page)).toHaveAccessibleName('Possible duplicate expense')
  await expect(action(dialog(page), 'Review matching expense')).toHaveClass(/primary/)
  const buttons = dialog(page).getByRole('button')
  const geometry = await buttons.evaluateAll(items => items.map(item => ({ x: item.offsetLeft, y: item.offsetTop, w: item.offsetWidth })))
  expect(new Set(geometry.map(item => item.w)).size).toBe(1)
  expect(new Set(geometry.map(item => item.y)).size).toBe(3)
})

test('contextual shortcuts preserve scroll, custom allocations, live text and open sections', async ({ page }) => {
  await page.goto(appPath)
  const main = await quickSplit(page, ['Aster'])
  const header = main.locator('.context-header')
  const theme = action(header, 'Theme')
  const language = action(header, 'Language')
  for (const shortcut of [theme, language]) {
    const size = await shortcut.boundingBox()
    expect(size.width).toBeGreaterThanOrEqual(44)
    expect(size.height).toBeGreaterThanOrEqual(44)
  }
  await field(main, 'Amount').fill('16.01')
  await field(main, 'Description').fill('Keep this bill')
  await field(main, 'New person').fill('Unadded name')
  await main.getByRole('radio', { name: 'By amount' }).check()
  await field(main, 'You').fill('0')
  await field(main, 'Aster').fill('16.01')
  await field(main, 'Aster').blur()
  await page.evaluate(() => window.scrollTo(0, 125))
  const before = await page.evaluate(() => ({ y: scrollY, route: location.hash }))
  expect(before.y).toBe(125)
  const tapShortcut = async shortcut => {
    const box = await shortcut.boundingBox()
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  }
  // A locator tap can scroll a sticky control into view before sending the tap.
  await tapShortcut(theme)
  expect(await page.evaluate(() => ({ y: scrollY, route: location.hash }))).toEqual(before)
  await tapShortcut(language)
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  expect(await page.evaluate(() => ({ y: scrollY, route: location.hash }))).toEqual(before)
  await expect(field(main, 'จำนวนเงิน')).toHaveValue('16.01')
  await expect(field(main, 'รายละเอียด')).toHaveValue('Keep this bill')
  await expect(field(main, 'ชื่อใหม่')).toHaveValue('Unadded name')
  await expect(field(main, 'คุณ')).toHaveValue('0')
  await expect(field(main, 'Aster')).toHaveValue('16.01')
  await main.getByRole('radio', { name: 'แบ่งเท่ากัน' }).check()
  const disclosure = main.locator('.split-people')
  await disclosure.locator('summary').click()
  await action(header, 'ภาษา').tap()
  await expect(disclosure).toHaveAttribute('open', '')
  await main.getByRole('radio', { name: 'By item' }).check()
  await action(main, 'Add item').click()
  const secondItem = main.getByRole('group', { name: 'Item 2', exact: true })
  await field(secondItem, 'Item name').fill('Second item')
  await field(secondItem, 'Amount').fill('16.01')
  await action(header, 'Language').tap()
  await expect(main.getByRole('radio', { name: 'แยกตามรายการ' })).toBeChecked()
  await expect(field(main.getByRole('group', { name: 'รายการที่ 1', exact: true }), 'ชื่อรายการ')).toHaveValue('')
  await expect(field(main.getByRole('group', { name: 'รายการที่ 2', exact: true }), 'ชื่อรายการ')).toHaveValue('Second item')
})

test('narrow forms keep native dates, stable focus rings and strict decimal fields', async ({ page }) => {
  await page.goto(appPath)
  const main = await createSession(page, ['Aster'])
  await action(main, 'Add expense').click()
  const amount = field(main, 'Amount')
  const bounds = await amount.evaluate(control => ({ width: control.offsetWidth, height: control.offsetHeight }))
  await amount.focus()
  expect(await amount.evaluate(control => ({ width: control.offsetWidth, height: control.offsetHeight }))).toEqual(bounds)
  await expect(amount).toHaveCSS('border-top-color', 'rgb(40, 107, 166)')
  await expect(amount).toHaveCSS('box-shadow', /rgb\(220, 235, 249\)/)
  await expect(amount.locator('xpath=ancestor::label').locator('span').first()).toHaveCSS('color', 'rgb(40, 107, 166)')
  expect(await amount.evaluate(control => parseFloat(getComputedStyle(control).fontSize))).toBeGreaterThanOrEqual(16)
  await expect(amount).toHaveAttribute('inputmode', 'decimal')
  const nativeDate = field(main, 'Date')
  await expect(nativeDate).toHaveAttribute('type', 'date')
  expect(await nativeDate.evaluate(control => {
    const dateBox = control.getBoundingClientRect();
    const parent = control.closest('label').getBoundingClientRect();
    return dateBox.left >= parent.left - 1 && dateBox.right <= parent.right + 1 && dateBox.right <= innerWidth;
  })).toBe(true)
  await amount.fill('1e2')
  await action(main, 'Save').click()
  await expect(amount).toHaveValue('1e2')
  await expect(amount).toHaveAttribute('aria-invalid', 'true')
  await expect(main.getByText('Enter a valid amount greater than zero.')).toBeVisible()
  expect((await storedDocument(page)).sessions[0].expenses).toHaveLength(0)
  await amount.fill('20.01')
  await expect(amount).not.toHaveAttribute('aria-invalid', 'true')
  const saveButtons = main.locator('.expense-save-actions button')
  const expectAligned = async () => {
    const heights = await saveButtons.evaluateAll(buttons => buttons.map(button => button.offsetHeight))
    expect(heights).toHaveLength(2)
    expect(heights[0]).toBeGreaterThanOrEqual(44)
    expect(heights[1]).toBe(heights[0])
  }
  await expectAligned()
  await action(main.locator('.context-header'), 'Language').tap()
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  await expectAligned()
  await action(main.locator('.context-header'), 'ภาษา').tap()
  await main.getByRole('radio', { name: 'By item' }).check()
  await expect(field(main, 'Amount')).toHaveAttribute('inputmode', 'decimal')
  await main.getByRole('radio', { name: 'By amount' }).check()
  await expect(field(main, 'Aster')).toHaveAttribute('inputmode', 'decimal')
  await action(main, 'Discard draft').click()
  const sizes = await dialog(page).getByRole('button').evaluateAll(buttons => buttons.map(button => button.offsetWidth))
  expect(sizes).toHaveLength(2)
  expect(Math.abs(sizes[0] - sizes[1])).toBeLessThanOrEqual(1)
})

test('positive and negative amounts meet text contrast in both themes', async ({ page }) => {
  await page.goto(appPath)
  const main = await quickSplit(page, ['Aster'])
  await field(main, 'Amount').fill('20')
  await action(main, 'Save & view settlement').click()
  await openMoreOptions(main)
  const balances = page.getByTestId('balances')
  await expect(balances).toBeVisible()
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await action(main, 'Theme').tap()
    const ratios = await balances.locator('.credit-value .amount, .debit-value .amount').evaluateAll(amounts => {
      function luminance(color) {
        return color.match(/\d+/g).slice(0, 3).map(Number).map(number => number / 255)
          .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
          .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
      }
      return amounts.map(amount => {
        const foreground = luminance(getComputedStyle(amount).color);
        const background = luminance(getComputedStyle(amount.closest('.settlement-more')).backgroundColor);
        return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      });
    })
    expect(ratios).toHaveLength(2)
    for (const contrast of ratios) expect(contrast).toBeGreaterThanOrEqual(4.5)
  }
  await action(main, 'Record partial payment').tap()
  await expect(field(dialog(page), 'Amount')).toHaveAttribute('inputmode', 'decimal')
})
