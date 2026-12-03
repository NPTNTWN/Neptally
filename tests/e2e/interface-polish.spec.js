import { expect } from '@playwright/test'
import { test } from './support.js'

test('settings help is a navigation row and preference tracks share a width', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/neptally/#settings')
  await page.screenshot({ path: info.outputPath('settings.png') })
  const link = page.getByRole('link', { name: 'Help Center' })
  await expect(link.locator('.icon')).toHaveCount(2)
  const widths = await page.locator('.segments').evaluateAll(items => items.map(item => item.getBoundingClientRect().width))
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1)
})

test('People actions keep edit on the right and restore archived contacts', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/neptally/#people')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('textbox', { name: 'New person' }).fill('Synthetic person')
  await page.getByRole('button', { name: 'Add person' }).click()
  const row = page.getByTestId('contacts').locator('li').filter({ hasText: 'Synthetic person' })
  await expect(row.getByRole('button')).toHaveCount(2)
  await expect(row.getByRole('button').nth(0)).toHaveAttribute('aria-label', 'Archive')
  await expect(row.getByRole('button').nth(1)).toHaveAttribute('aria-label', 'Edit')
  await expect(page.locator('.self-row').getByRole('button')).toHaveCount(1)
  await page.screenshot({ path: info.outputPath('people.png') })
  await row.getByRole('button', { name: 'Archive' }).click()
  await expect(row.getByRole('button', { name: 'Restore' })).toBeVisible()
  await row.getByRole('button', { name: 'Restore' }).click()
  await expect(row.getByRole('button', { name: 'Archive' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
