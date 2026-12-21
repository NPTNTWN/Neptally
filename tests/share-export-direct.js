import { chromium } from '@playwright/test';
import { createEmptyDocument, validateDocument } from '../storage.js';
import { allocateCustom } from '../calculations.js';

const timeout = setTimeout(() => { console.error('Direct export check timed out'); process.exit(2); }, 30000);
const now = '2026-12-01T10:00:00.000Z', date = '2026-12-01';
const doc = createEmptyDocument({ selfPersonId: 'owner', now, language: 'en', theme: 'light' });
for (let i = 1; i <= 12; i++) doc.people.push({ id: `p${i}`, name: `Synthetic participant ${i}`, archived: false, createdAt: now, updatedAt: now });
const shares = Object.fromEntries(doc.people.slice(1).map(person => [person.id, 1000]));
doc.sessions.push({ id: 'trip', kind: 'session', name: 'Synthetic trip', eventDate: date, status: 'open', currency: 'THB', currencyLockedAt: now,
  createdAt: now, updatedAt: now, completedAt: null, memberIds: doc.people.map(person => person.id), inactiveIds: [], payments: [],
  expenses: [{ id: 'meal', description: 'Dinner', expenseDate: date, totalMinor: 12000, payerId: 'owner', method: 'custom',
    allocation: allocateCustom(12000, shares), policyId: 'ceil-v1', acknowledgement: null, createdAt: now, updatedAt: now }] });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 720 } });
  await page.addInitScript(() => {
    window.drawn = []; window.images = [];
    const fill = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...args) { window.drawn.push({ text: String(text), x, y, align: this.textAlign }); return fill.call(this, text, x, y, ...args); };
    const image = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) { window.images.push(source.src); return image.call(this, source, ...args); };
    HTMLAnchorElement.prototype.click = function () {};
  });
  const url = new URL('../index.html', import.meta.url).href;
  await page.goto(url);
  await page.evaluate(data => localStorage.setItem('neptally:data', JSON.stringify(data)), validateDocument(doc));
  await page.goto(url + '#settle/trip'); await page.reload();
  const button = name => page.getByRole('dialog').getByRole('button', { name, exact: true });
  await page.getByRole('main').getByRole('button', { name: 'Share summary' }).click();
  await button('Visual').click(); await button('Both').click();
  for (const dark of [false, true]) {
    if (dark) { await button('Dark').click(); await button('ไทย').click(); }
    await page.evaluate(() => { window.drawn = []; window.images = []; window.exportDone = false; const original = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (callback, ...args) { window.exportHeight = this.height / 2; return original.call(this, blob => { window.exportDone = !!blob; callback(blob); }, ...args); }; });
    await button('Save image').click();
    await page.waitForFunction(() => window.exportDone, null, { timeout: 10000 });
    const result = await page.evaluate(() => ({ drawn: window.drawn, images: window.images, height: window.exportHeight }));
    const label = result.drawn.find(entry => entry.text === (dark ? 'ยอดที่ยังต้องโอน' : 'Outstanding total'));
    const amount = result.drawn.find(entry => label && entry.text === '฿120.00' && entry.x === label.x && entry.y > label.y && entry.align === 'left');
    const lastParticipant = result.drawn.filter(entry => entry.text.includes('Synthetic participant 12')).at(-1);
    if (!amount || !result.images.some(src => src.startsWith('data:image/svg+xml;base64,')) || !lastParticipant || lastParticipant.y <= 720 || lastParticipant.y >= result.height) throw new Error('Export content check failed');
  }
  console.log('PASS: local-file combined exports, light English and dark Thai, embedded SVG logo, aligned primary amount, final participant');
} finally { clearTimeout(timeout); await browser.close(); }
