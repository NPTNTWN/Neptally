import { expect } from '@playwright/test'
import { test } from './support.js'

test('help center offers six tutorials and five collapsed FAQs', async ({ page }) => {
  await page.goto('/neptally/')
  await page.getByRole('link', { name: 'New to Neptally?' }).click()
  await expect(page.getByRole('heading', { name: 'Help Center' })).toBeVisible()
  await expect(page.locator('.help-topics a')).toHaveCount(6)
  await expect(page.locator('.help-faq details')).toHaveCount(5)
  await expect(page.locator('.help-faq details[open]')).toHaveCount(0)
  await page.getByRole('link', { name: 'Split methods' }).click()
  await expect(page.getByText('A = 300, B = 150, C = 150')).toBeVisible()
})


test('bilingual help layouts, navigation and shortcuts', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/neptally/')
  await page.screenshot({ path: testInfo.outputPath('empty-home.png') })
  await page.getByRole('link', { name: 'New to Neptally?' }).click()
  await page.screenshot({ path: testInfo.outputPath('help-light.png') })
  await page.getByText('How are Quick Split and New Session different?').click()
  await page.screenshot({ path: testInfo.outputPath('faq-expanded.png') })
  await page.getByRole('button', { name: 'Theme' }).click()
  await page.screenshot({ path: testInfo.outputPath('help-dark.png') })
  for (const name of ['Quick Split', 'New Session', 'Split methods', 'Settlement', 'Share summary', 'Data & Backup']) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    if (name === 'Split methods') await page.screenshot({ path: testInfo.outputPath('tutorial-en.png') })
    await page.getByRole('button', { name: 'Back', exact: true }).click()
  }
  await page.getByRole('button', { name: 'Language' }).click()
  await page.getByRole('link', { name: 'วิธีหาร', exact: true }).click()
  await expect(page.getByText('A = 300, B = 150, C = 150')).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('tutorial-th.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('drafts suppress onboarding and shortcut preserves a pending draft', async ({ page }) => {
  await page.goto('/neptally/')
  await page.getByRole('button', { name: 'Quick Split', exact: true }).click()
  await page.getByRole('combobox', { name: 'Description' }).fill('Synthetic draft')
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByRole('link', { name: 'New to Neptally?' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('link', { name: 'Help Center' }).click()
  await page.getByRole('link', { name: 'Quick Split', exact: true }).click()
  await page.getByRole('button', { name: 'Start splitting' }).click()
  await expect(page.getByRole('combobox', { name: 'Description' })).toHaveValue('Synthetic draft')
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('neptally:data')).drafts.quick.expense.description)).toBe('Synthetic draft')
})
