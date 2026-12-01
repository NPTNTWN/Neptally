import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { allocateEqual } from '../calculations.js';
import { STORAGE_KEY, createEmptyDocument, validateDocument } from '../storage.js';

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

function fixture(theme, route) {
  const doc = createEmptyDocument({ selfPersonId: 'self', theme, now });
  doc.people.push(...[['space', 'Space'], ['ploy', 'Ploy'], ['napas', 'Napas']]
    .map(([id, name]) => ({ id, name, archived: false, createdAt: now, updatedAt: now })));
  doc.groups.push({ id: 'dinner-crew', name: 'Dinner crew', memberIds: roster });
  const expense = (id, description, totalMinor, payerId, beneficiaries) => ({
    id, description, totalMinor, payerId, expenseDate: date, method: 'equal',
    allocation: allocateEqual(totalMinor, beneficiaries), policyId: 'ceil-v1',
    acknowledgement: null, createdAt: now, updatedAt: now,
  });
  const shared = { eventDate: date, currencyLockedAt: now, createdAt: now, updatedAt: now, inactiveIds: [] };
  doc.sessions.push({
    ...shared, id: 'dinner', kind: 'session', name: 'Dinner', status: 'open', completedAt: null,
    currency: 'CNY', memberIds: roster, expenses: [
      expense('rice', 'Rice', 400, 'self', ['self', 'napas']),
      expense('beef', 'Beef', 3000, 'self', roster),
      expense('drinks', 'Drinks', 600, 'napas', ['space', 'ploy', 'napas']),
      expense('ride', 'Taxi', 2000, 'space', roster),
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

const sizes = [
  { name: 'mobile', width: 390, height: 844, touch: true },
  { name: 'tablet', width: 768, height: 1024, touch: true },
  { name: 'desktop', width: 1440, height: 900, touch: false },
];
const screens = {
  home: 'home', setup: 'setup/quick', expense: 'expense/dinner', session: 'session/dinner',
  settlement: 'settle/dinner', people: 'people', history: 'history', settings: 'settings',
};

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
  for (const { name, width, height, touch } of sizes) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, locale: 'en-US', colorScheme: theme });
      try {
        for (const [screen, route] of Object.entries(screens)) {
          const page = await context.newPage();
          const errors = [];
          page.on('pageerror', error => errors.push(error.message));
          page.on('response', response => {
            if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
          });
          await page.addInitScript(({ key, doc }) => localStorage.setItem(key, JSON.stringify(doc)),
            { key: STORAGE_KEY, doc: fixture(theme, route) });
          await page.goto(`${origin}/neptally/#${route}`);
          await page.getByRole('heading', { level: 1 }).waitFor();
          const actual = await page.evaluate(() => ({
            theme: document.documentElement.dataset.theme, width: document.documentElement.scrollWidth,
            navigation: getComputedStyle(document.querySelector('nav')).position,
          }));
          if (actual.theme !== theme || actual.width > width || actual.navigation !== 'fixed') {
            throw new Error(`${screen} ${name} ${theme} has unexpected layout ${JSON.stringify(actual)}`);
          }
          await page.screenshot({ path: `${output}${name}-${theme}-${screen}.png`, animations: 'disabled' });
          if (errors.length) throw new Error(`${screen} ${name} ${theme}: ${errors.join(', ')}`);
          count += 1;
          await page.close();
        }
      } finally { await context.close(); }
    }
  }
  console.log(`Captured ${count} Chromium ${browser.version()} screenshots in ${output}`);
} finally {
  await browser?.close();
  server.kill();
}
