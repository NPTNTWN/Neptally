import { expect } from '@playwright/test'
import { test } from './support.js'

test('touch theme action does not retain a hover border', async ({ browser }, info) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await page.goto('http://127.0.0.1:4173/neptally/')
  const button = page.getByRole('button', { name: 'Theme' })
  await button.tap()
  await page.screenshot({ path: info.outputPath('touch-theme.png') })
  const state = await button.evaluate(el => ({ hover: el.matches(':hover'), border: getComputedStyle(el).borderTopColor, transparent: getComputedStyle(el).backgroundColor }))
  expect(state.border).not.toBe('rgb(131, 184, 230)')
  expect(await button.evaluate(el => { const css = getComputedStyle(el); return css.outlineStyle === 'none' || css.outlineColor === 'rgba(0, 0, 0, 0)' })).toBe(true)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(button).toBeFocused()
  expect(await button.evaluate(el => getComputedStyle(el).outlineColor)).not.toBe('rgba(0, 0, 0, 0)')
  await context.close()
})

test('equivalent home cards have equal heights at 390px', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/neptally/')
  await page.screenshot({ path: info.outputPath('home.png') })
  const sizes = await page.locator('.start-cards button').evaluateAll(items => items.map(el => el.getBoundingClientRect().height))
  expect(sizes[0]).toBe(sizes[1])
})

test('representative layouts wrap at mobile and desktop widths', async ({ page }, info) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/neptally/')
    if (width === 320) await page.evaluate(() => { document.documentElement.style.fontSize = '18px' })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const cardSizes = await page.locator('.start-cards button').evaluateAll(items => items.map(el => el.getBoundingClientRect().height))
    expect(Math.abs(cardSizes[0] - cardSizes[1])).toBeLessThan(1)
    await page.screenshot({ path: info.outputPath(`home-${width}.png`) })
    await page.getByRole('button', { name: 'Language' }).click()
    await page.getByRole('button', { name: 'ธีม' }).click()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath(`home-th-dark-${width}.png`) })
    await page.getByRole('link', { name: 'ตั้งค่า', exact: true }).click()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath(`settings-th-dark-${width}.png`) })
    await page.evaluate(() => localStorage.removeItem('neptally:data'))
  }
})

test('keyboard focus and dialog restoration remain visible', async ({ page }) => {
  await page.goto('/neptally/#people')
  const edit = page.locator('.self-row button')
  await edit.focus()
  await expect(edit).toBeFocused()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(edit).toBeFocused()
  expect(await edit.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe('none')
})
