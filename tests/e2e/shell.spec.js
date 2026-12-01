import { expect } from '@playwright/test'
import { action, addPerson, appPath, storedDocument, test } from './support.js'

test('fresh static subpath has accessible navigation and serves local assets', async ({ page }, testInfo) => {
  const failedResponses = []
  const consoleErrors = []
  page.on('response', response => {
    if (!response.ok() && response.status() !== 304) failedResponses.push(response.url())
  })
  page.on('pageerror', error => consoleErrors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })

  const response = await page.goto(appPath)
  expect(response.ok()).toBe(true)
  const main = page.getByRole('main')
  await expect(action(main, /quick split/i)).toBeVisible()
  await expect(action(main, /new session/i)).toBeVisible()
  await expect(main).toContainText(/no (active sessions|drafts)|nothing|start/i)

  const nav = page.getByRole('navigation').filter({ hasText: /history/i })
  for (const name of ['Home', 'People', 'History', 'Settings']) {
    await expect(nav.getByText(name, { exact: true })).toBeVisible()
  }
  await nav.getByText('History', { exact: true }).click()
  await expect(main.getByRole('heading', { name: /history/i })).toBeVisible()
  await page.reload()
  await expect(main.getByRole('heading', { name: /history/i })).toBeVisible()
  await page.getByRole('banner').getByRole('link', { name: /neptally|home/i }).click()
  await expect(action(main, /quick split/i)).toBeVisible()

  const assets = await page.evaluate(async () => {
    const sources = [
      ...Array.from(document.querySelectorAll('link[rel~="icon"], link[rel="stylesheet"]'), node => node.href),
      ...Array.from(document.querySelectorAll('script[src], header img[src]'), node => node.src),
    ]
    return Promise.all(sources.map(async source => {
      const url = new URL(source)
      const response = await fetch(url)
      return { pathname: url.pathname, sameOrigin: url.origin === location.origin, ok: response.ok }
    }))
  })
  expect(assets.map(asset => asset.pathname)).toEqual(expect.arrayContaining([
    '/neptally/neptally.js',
    '/neptally/style.css',
    '/neptally/assets/logo.svg',
  ]))
  for (const asset of assets) {
    expect(asset).toMatchObject({ sameOrigin: true, ok: true })
    expect(asset.pathname).toMatch(/^\/neptally\//)
  }
  expect(failedResponses).toEqual([])
  expect(consoleErrors).toEqual([])
  await page.screenshot({ path: testInfo.outputPath('home.png') })
})

test('the static document explains how to proceed with JavaScript disabled', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
  try {
    const page = await context.newPage()
    await page.goto(appPath)
    await expect(page.getByText(/enable javascript|requires javascript/i)).toBeVisible()
  } finally {
    await context.close()
  }
})

test('a loaded application responds to offline navigation', async ({ context, page }) => {
  await page.goto(appPath)
  const main = page.getByRole('main')
  await expect(action(main, /quick split/i)).toBeVisible()
  await context.setOffline(true)
  try {
    await expect(page.getByText(/offline/i).first()).toBeVisible()
    await page.getByRole('navigation').filter({ hasText: /history/i })
      .getByText('People', { exact: true }).click()
    await expect(main.getByRole('heading', { name: 'People', exact: true })).toBeVisible()
    await addPerson(main, 'Offline test contact')
    expect((await storedDocument(page)).people.map(person => person.name)).toContain('Offline test contact')
  } finally {
    await context.setOffline(false)
  }
})
