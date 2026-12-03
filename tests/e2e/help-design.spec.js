import { expect } from '@playwright/test'
import { test } from './support.js'
test('help uses descriptive cards and a unified FAQ panel', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/neptally/#help')
  await page.screenshot({ path: info.outputPath('help-before.png') })
  await expect(page.locator('.help-topic-description')).toHaveCount(6)
  await expect(page.locator('.help-faq-panel details')).toHaveCount(5)
  await expect(page.locator('.help-faq-panel summary .icon')).toHaveCount(5)
})

test('help cards and tutorials adapt across widths and languages', async ({ page }, info) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/neptally/#help')
    await page.reload()
    await page.evaluate(() => { document.documentElement.style.fontSize = '18px' })
    await expect(page.locator('.help-topics a')).toHaveCount(6)
    const heights = await page.locator('.help-topics a').evaluateAll(items => items.map(item => item.getBoundingClientRect().height))
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath(`help-en-light-${width}.png`) })
    if (width === 320) {
      await page.locator('.help-faq summary').first().click()
      await expect(page.locator('.help-faq details').first()).toHaveAttribute('open', '')
      await page.screenshot({ path: info.outputPath('faq-expanded.png') })
      await page.getByRole('link', { name: 'Quick Split', exact: true }).click()
      await page.screenshot({ path: info.outputPath('quick-en-light.png') })
      await page.getByRole('button', { name: 'Back', exact: true }).click()
      await page.getByRole('link', { name: 'Split methods', exact: true }).click()
      await page.screenshot({ path: info.outputPath('split-en-light.png') })
      await page.getByRole('button', { name: 'Back', exact: true }).click()
    }
    await page.getByRole('button', { name: 'Theme' }).click()
    await page.getByRole('button', { name: 'Language' }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath(`help-th-dark-${width}.png`) })
    await page.getByRole('link', { name: 'หารบิล', exact: true }).click()
    await expect(page.locator('.help-step-number')).toHaveCount(3)
    await expect(page.locator('.help-example')).toContainText('฿600')
    if (width === 320) await page.screenshot({ path: info.outputPath('quick-th-dark.png') })
    await page.getByRole('button', { name: 'กลับ', exact: true }).click()
    await page.getByRole('link', { name: 'วิธีหาร', exact: true }).click()
    await expect(page.locator('.help-example')).toContainText('A = 300, B = 150, C = 150')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (width === 320) await page.screenshot({ path: info.outputPath('split-th-dark.png') })
    await page.evaluate(() => localStorage.removeItem('neptally:data'))
  }
})

test('all six tutorials show steps and a visual example', async ({ page }) => {
  await page.goto('/neptally/#help')
  for (const name of ['Quick Split', 'New Session', 'Split methods', 'Settlement', 'Share summary', 'Data & Backup']) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page.locator('.help-step-number')).toHaveCount(name === 'Settlement' || name === 'Share summary' ? 4 : 3)
    await expect(page.locator('.help-example')).toBeVisible()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
  }
})

test('FAQ disclosure opens and closes from the keyboard', async ({ page }) => {
  await page.goto('/neptally/#help')
  const summary = page.locator('.help-faq summary').first()
  await summary.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.help-faq details').first()).toHaveAttribute('open', '')
  await page.keyboard.press('Space')
  await expect(page.locator('.help-faq details').first()).not.toHaveAttribute('open', '')
})
