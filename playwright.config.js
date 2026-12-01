import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const localBrowsers = fileURLToPath(new URL('./.playwright-browsers', import.meta.url));
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(localBrowsers)) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = localBrowsers;
}

const port = Number(process.env.PORT || 4173);
const baseURL = `http://127.0.0.1:${port}/neptally/`;
export default defineConfig({
  testDir: './tests/e2e',
  reporter: 'list',
  workers: 2,
  timeout: 30_000,
  use: { baseURL, locale: 'en-US', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: ['chromium', 'firefox', 'webkit'].map(browserName => ({
    name: browserName,
    use: { browserName, channel: browserName === 'chromium' ? process.env.NEPTALLY_CHROMIUM_CHANNEL : undefined },
  })),
  webServer: { command: 'node tests/serve.js', url: `http://127.0.0.1:${port}/health`, env: { FORCE_COLOR: '0' } },
});
