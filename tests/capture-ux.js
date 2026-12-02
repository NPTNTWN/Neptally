import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { allocateEqual } from '../calculations.js';
import { STORAGE_KEY, createEmptyDocument, validateDocument } from '../storage.js';
import { t } from '../language.js';

const localBrowsers = fileURLToPath(new URL('../.playwright-browsers', import.meta.url));
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(localBrowsers)) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = localBrowsers;
}

const { chromium } = await import('playwright');
const output = fileURLToPath(new URL('../test-results/ux-captures/', import.meta.url));
const port = Number(process.env.PORT || 4210);
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['tests/serve.js'], {
  env: { ...process.env, PORT: String(port) }, windowsHide: true, stdio: 'inherit',
});
const now = '2026-11-30T09:30:00.000Z';
const date = '2026-11-30';
const roster = ['self', 'space', 'ploy', 'napas'];

function fixture({ theme, language, empty }, route) {
  const doc = createEmptyDocument({ selfPersonId: 'self', theme, language, now });
  if (empty) return doc;
  doc.people.push(...[['space', 'Synthetic Alexandra Montgomery'], ['ploy', 'Synthetic Avery Montgomery'],
    ['napas', 'ผู้เข้าร่วมทดสอบชื่อภาษาไทยยาวมากสำหรับหน้าจอโทรศัพท์']]
    .map(([id, name]) => ({ id, name, archived: false, createdAt: now, updatedAt: now })));
  doc.groups.push({ id: 'dinner-crew', name: 'Dinner crew', memberIds: roster });
  const expense = (id, description, totalMinor, payerId, beneficiaries) => ({
    id, description, totalMinor, payerId, expenseDate: date, method: 'equal',
    allocation: allocateEqual(totalMinor, beneficiaries), policyId: 'ceil-v1',
    acknowledgement: null, createdAt: now, updatedAt: now,
  });
  const shared = { eventDate: date, currencyLockedAt: now, createdAt: now, updatedAt: now, inactiveIds: [] };
  doc.sessions.push({
    ...shared, id: 'dinner', kind: 'session', name: 'Synthetic weekend dinner and activities', status: 'open', completedAt: null,
    currency: 'CNY', memberIds: roster, expenses: [
      expense('rice', 'Rice', 400, 'self', ['self', 'napas']),
      expense('beef', 'Beef', 3000, 'self', roster),
      expense('drinks', 'Drinks', 600, 'napas', ['space', 'ploy', 'napas']),
      expense('ride', 'Taxi', 2000, 'space', roster),
      expense('large', 'Synthetic long expense description for the group', 99_000_000, 'self', roster),
    ],
    payments: [{ id: 'cash', fromId: 'napas', toId: 'self', amountMinor: 250, paymentDate: date, createdAt: now }],
  }, {
    ...shared, id: 'cafe', kind: 'quick', name: 'Café', status: 'completed', completedAt: now,
    currency: 'THB', memberIds: ['self', 'space'],
    expenses: [expense('coffee', 'Coffee', 8500, 'self', ['self'])], payments: [],
  });
  if (route === 'setup/quick') doc.drafts.setup = {
    mode: 'setup', kind: 'quick', name: 'Dinner', eventDate: date, currency: 'CNY',
    memberIds: ['self', 'space', 'ploy'],
  };
  if (route === 'expense/dinner') doc.drafts.bySessionId.dinner = {
    mode: 'new', description: 'Drinks A', expenseDate: date, payerId: 'self', method: 'equal',
    amount: '10.00', beneficiaryIds: roster, customAmounts: {}, items: [],
  };
  return validateDocument(doc);
}

const screens = {
  home: 'home', quick: 'setup/quick', setup: 'setup/session', session: 'session/dinner',
  expense: 'expense/dinner', itemized: 'expense/dinner', settlement: 'settle/dinner', summary: 'settle/dinner',
  people: 'people', history: 'history', settings: 'settings', menu: 'session/dinner',
};
const cases = [
  { width: 320, height: 568, theme: 'dark', language: 'th', screens: Object.keys(screens) },
  { width: 375, height: 667, theme: 'light', language: 'en', screens: ['home', 'quick', 'setup', 'expense', 'settings'] },
  { width: 390, height: 844, theme: 'dark', language: 'en', screens: ['home', 'session', 'expense', 'itemized', 'settlement', 'summary', 'menu'] },
  { width: 430, height: 932, theme: 'light', language: 'th', empty: true, screens: ['home', 'people', 'history', 'settings'] },
  { width: 768, height: 1024, theme: 'dark', language: 'th', screens: ['home', 'quick', 'setup', 'people', 'history', 'settings'] },
  { width: 1440, height: 900, theme: 'light', language: 'en', screens: Object.keys(screens) },
];

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (server.exitCode !== null) throw new Error(`Local server exited with code ${server.exitCode}`);
    try {
      const response = await fetch(`${origin}/health`, { signal: AbortSignal.timeout(500) });
      if (response.ok) return;
    } catch { /* The local server is starting. */ }
    await setTimeout(100);
  }
  throw new Error('Local screenshot server did not start');
}

let browser;
let count = 0;
try {
  await waitForServer();
  await mkdir(output, { recursive: true });
  browser = await chromium.launch();
  for (const profile of cases) {
      const { width, height, theme, language } = profile;
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: width <= 768, locale: language, colorScheme: theme });
      try {
        for (const screen of profile.screens) {
          const route = screens[screen];
          const page = await context.newPage();
          const errors = [];
          page.on('pageerror', error => errors.push(error.message));
          page.on('response', response => {
            if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
          });
          await page.addInitScript(({ key, doc }) => localStorage.setItem(key, JSON.stringify(doc)),
            { key: STORAGE_KEY, doc: fixture(profile, route) });
          await page.goto(`${origin}/neptally/#${route}`);
          await page.getByRole('heading', { level: 1 }).waitFor();
          if (screen === 'itemized') {
            await page.getByRole('radio', { name: t(language, 'itemized'), exact: true }).check();
            await page.getByLabel(t(language, 'itemName'), { exact: true }).fill('Synthetic item');
          }
          if (screen === 'summary') await page.getByRole('button', { name: t(language, 'shareSummary'), exact: true }).click();
          if (screen === 'menu') await page.getByTestId('session-actions').getByRole('button').first().click();
          const editing = ['quick', 'expense', 'itemized'].includes(screen) && width <= 768;
          const actual = await page.evaluate(() => ({
            theme: document.documentElement.dataset.theme, width: document.documentElement.scrollWidth,
            language: document.documentElement.lang,
            navigation: getComputedStyle(document.querySelector('nav')).display,
            headings: document.querySelectorAll('h1').length,
          }));
          if (actual.theme !== theme || actual.language !== language || actual.headings !== 1 || actual.width > width
              || (actual.navigation === 'none') !== editing) {
            throw new Error(`${screen} ${width} ${theme} has unexpected layout ${JSON.stringify(actual)}`);
          }
          if (editing) {
            const buttons = await page.locator('.expense-save-actions button').evaluateAll(controls => controls.map(control => {
              const { left, right, top, bottom, height } = control.getBoundingClientRect();
              return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight && height >= 44;
            }));
            if (!buttons.length || buttons.includes(false)) throw new Error(`${screen} ${width} has a clipped Save action`);
          }
          await page.screenshot({ path: `${output}${width}-${language}-${theme}-${screen}.png`, animations: 'disabled' });
          if (errors.length) throw new Error(`${screen} ${width} ${theme}: ${errors.join(', ')}`);
          count += 1;
          await page.close();
        }
      } finally { await context.close(); }
  }
  console.log(`Captured ${count} Chromium ${browser.version()} screenshots in ${output}`);
} finally {
  await browser?.close();
  server.kill();
}
