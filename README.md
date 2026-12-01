# Neptally — Development package
Shared expenses, simplified. A project by NPTNTWN.

**Status** — Stage 3 development build 0.4.1. The public target is 1.0.0. Release requires real-device acceptance and separate owner approval.

## Start here
1. Read docs/SPEC.md — approved V1 scope and product decisions.
2. Read docs/ARCHITECTURE.md — seven main runtime files and implementation sequence.
3. Read docs/QA.md — tests and release gates. Review AGENTS.md — AI rules.
4. Review the [Stage 3 implementation plan](docs/superpowers/plans/2026-11-30-neptally-v1-implementation.md) and use CODEX-START.md for the approval handoff.

## Approved V1 baseline
- Upward rounding: payer gets the surplus even if excluded from the split; explicit acknowledgement when reimbursements exceed original expense, or choose exact custom amounts. See SPEC financial examples.
- Header: logo left; theme, EN/TH, settings grouped right as Prototype 0.2. Default CNY, browser language/theme on first visit when supported, otherwise English.
- Storage uses schema version 1, full backup replacement and best-effort multi-tab conflict detection. When storage is unavailable, temporary work can be exported as JSON. Expenses are capped at 1,000,000 CNY/THB with checked safe-integer arithmetic throughout.

## Documents
AGENTS.md — ongoing AI rules; docs/MAINTENANCE.md — file map and reusable change prompt; docs/USER-GUIDE.md — bilingual in-app help draft; CHANGELOG.md — project/version log; CODEX-START.md — staged initial prompt. Update documentation as code evolves.

## Run locally

Keep the project files together and double-click `index.html`. Open it with Chrome if another browser is your default. The folder includes everything needed to launch.

Chrome may keep file-based saves tied to the file location and browser profile. Export a JSON backup from Settings before moving the folder or changing profiles. To bring existing records from localhost or a hosted copy, export there and restore the JSON in the file-based copy. If automatic clipboard access is denied, Copy summary displays selectable text.

## Test locally

Developer only. After editing a JavaScript source or an icon, regenerate the checked-in launch script with `node tests/build-direct-launch.js`. Use `node tests/build-direct-launch.js --check` to check for drift and `node --test tests/direct-launch.browser.js` to test the file launch in installed Chrome.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run test:unit
npm run test:e2e
```

`npm test` runs both suites. Playwright starts the localhost server for the browser suite. Stop a separately started server first, or set `PORT` to a free port. In PowerShell, use `npm.cmd` and `npx.cmd` if script execution policy blocks the PowerShell shims. On Windows with Chrome already installed, set `NEPTALLY_CHROMIUM_CHANNEL=chrome` and run `npm run test:e2e -- --project=chromium` to test that engine. The full matrix also requires Firefox and WebKit.

`npm run test:visual` captures the eight main screens at mobile, tablet and desktop widths in light and dark themes. It uses synthetic records and writes screenshots to `test-results/ux-captures/`. Run it separately using port 4210 or set `PORT` to another free port.

Keep the browser origin and `neptally:data` key stable across updates. Before reverting a build, export a JSON backup. Restore it on a compatible schema-1 build through Settings if needed. See [the QA gates](docs/QA.md) for real-device and publication requirements.
