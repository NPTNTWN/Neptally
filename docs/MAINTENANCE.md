# Neptally — Maintenance map
For the owner and developers. See the README for local serving and test commands.

| I want to change... | Start with | Check also |
|---|---|---|
| Colors, typography, button styling | style.css | visual tests |
| Phone layout, sticky header, bottom navigation | style.css | app.js, index.html |
| Logo, favicon, local Lucide icons | assets/ | index.html, app.js, assets/icons/LICENSE.txt |
| Homepage, navigation, history | app.js | style.css |
| Settings, language/theme toggle, user guide | app.js | language.js, storage.js, docs/USER-GUIDE.md |
| New session, repeated expense entry, itemized split | expenses.js | calculations.js, style.css |
| Expense rows, overflow menus, delete/undo | app.js | expenses.js, style.css, tests/e2e/workflows.spec.js |
| People and groups | app.js | expenses.js, storage.js |
| Roster and autocomplete | expenses.js | app.js, storage.js |
| Rounding, who owes whom, settlement math | calculations.js | tests/calculations.test.js, docs/SPEC.md |
| Settlement, share summary and payment confirmation | app.js | language.js, style.css, calculations.js, storage.js |
| Currency symbols, dates and translated labels | language.js | app.js, expenses.js |
| Local saves, drafts, import/export, migrations | storage.js | app.js, tests/storage.test.js |
| English or Thai text | language.js | affected view |
| App version | app.js (central constant) | package.json, package-lock.json, index.html asset URLs, README.md, CHANGELOG.md |
| Product requirements | docs/SPEC.md | docs/ARCHITECTURE.md |
| AI rules and quality gates | AGENTS.md | docs/QA.md |
| Local server and browser tests | tests/serve.js, tests/e2e/ | playwright.config.js, README.md |
| Double-click launch in Chrome | index.html, tests/build-direct-launch.js | neptally.js (generated), tests/direct-launch.browser.js, README.md |
| Mobile, tablet and desktop screenshots | tests/capture-ux.js | test-results/ux-captures/, README.md |

## Safe modification workflow
Approve one task or level at a time. Keep a separate backup of the working folder outside Git before editing website code. Change only relevant files and run targeted checks. For schema or rounding changes, include migration or financial regression checks as applicable. Reserve independent review and comprehensive QA for high-risk work or major releases. Review the results and manually approve the level before starting another.

## Reusable AI prompt
> Work on this approved Neptally task only [describe change]. Follow AGENTS.md. Back up the working folder before changing website code. Run targeted checks and report what changed, which files changed, actual test results, and remaining issues. Stop for my manual testing and approval.

## Troubleshooting quick reference
- Wrong amounts: reproduce with a small example, inspect calculation tests and payment ledger. Never manually change stored amounts to hide a bug.
- Data not saved: inspect the storage status and storage.js. In temporary mode, export the current work as JSON before closing or reloading. For corrupt or unsupported data, keep the stored bytes intact. Never clear all browser storage.
- Old UI after release: verify deployed commit and displayed app version, check browser cache; do not tell users to clear site data.
- Phone layout issue: note device, browser, orientation, screen size, keyboard state and screenshots; reproduce before editing CSS.
- Translation issue: specify EN/TH label and screen; keep user-entered names unchanged.

## Interface consistency
Future changes must align repeated controls and icons consistently. Give equivalent controls equal dimensions, rows a consistent minimum height, and content containers room to grow. Keep typography and spacing hierarchical and allow English and Thai text to wrap at narrow widths. Use rounded inset segmented selections and keep selection distinct from keyboard focus. Navigation rows fill their available width and end with a chevron; disclosure icons remain consistent. Structure dialogs with a clear title, summary and actions. Reuse existing theme variables and components.

Keep the shared content width centered, pair related actions evenly, and emphasize the next available action while retaining readable wrapped labels.

Place participant counts with their headings, reveal contact creation on request, and keep navigation rows, completion guidance, and repayment actions consistently aligned.
