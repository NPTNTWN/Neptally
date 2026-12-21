# Technical architecture — Neptally V1

## Seven hand-edited website files
| File | Responsibility |
|---|---|
| index.html | Semantic app shell, initial fallback, launch script, header/nav/modal roots |
| style.css | Design tokens, light/dark, responsive layout, components, focus and safe areas |
| app.js | Boot, routing/navigation, shared state/controller, Home/People/History/Settings/guide, modal and settlement presentation, version constant |
| expenses.js | Session/setup, expense forms and editing, item/participant management, autocomplete helper |
| calculations.js | Pure minor-unit parsing, allocations, rounding credits, ledger balances and suggested transfers; no DOM/storage |
| storage.js | Namespace, validation, load/save, migration, export/import, revision/conflict handling |
| language.js | EN/TH dictionaries, localized labels/date/number formatting |

Assets ship from `assets/logo.svg` and `assets/icons/`, which includes the Lucide license. The Node tests live in `tests/calculations.test.js` and `tests/storage.test.js`. Playwright workflows live in `tests/e2e/`. Development tooling includes `package.json`, its lockfile, `playwright.config.js` and `tests/serve.js`. See `docs/MAINTENANCE.md` for the file map.

## Dependencies and deployment
Both file and hosted launches load the checked-in classic script `neptally.js`. It is generated from the five JavaScript source files using the dependency-free maintenance script `tests/build-direct-launch.js`. The source modules remain the files to edit. File launches use embedded copies of local SVG masks because Chrome blocks those masks over file URLs. Settlement and its share previews use the same derived ledger and transfers. Share theme and language live only in the open dialog, with no storage write or upload. Expenses imports pure calculation/translation helpers as needed, receives callbacks/state from app; no circular dependencies. Storage may import pure validation/calculation helpers. Persistent actions validate, derive, write, then render. In temporary mode, validate and render the in-memory state with a visible unsaved status and JSON export. Use hash routes or equivalent static-host-compatible navigation, no server rewrites. Relative paths for GitHub project subdirectory. Users can double-click `index.html` in Chrome. The local HTTP server is available to developers for testing hosted paths. Test actual GitHub Pages subpath, asset cache update/version, and fresh browser. All user text inserted safely; use semantic labels, keyboard support and focus return on modal dismissal. Layout handles dynamic viewport/keyboard, no hidden primary buttons.

## Storage data shape
Root storage key `neptally:data` (stable, namespaced); document fields: schemaVersion:2, revision, preferences (name via self ID, language/theme/defaultCurrency), people[{id,name,archived}], groups[{id,name,memberIds}], sessions[{id,name,kind,currency,eventDate,currencyLockedAt,createdAt,updatedAt,completedAt,status,memberIds,inactiveIds,expenses[],payments[]}], and drafts (setup, by-session and Quick Split). Immediate expense deletion undo holds only the deleted expense and its session ID in memory for the current view. Clear the action after use, dismissal, leaving the view, another expense deletion or document replacement. Backups and persisted records omit the undo action. IDs stable and unique, generated with cryptographic random UUID or supported fallback with collision checks. Keep deleted/hidden people referenced by historical records; prevent orphan references. Expense includes id, description, expenseDate, payerId, method, totalMinor, selected IDs/custom/item inputs, nominalShares, roundingCreditMinor, policyId, creation/update timestamps. Payment includes id, fromId,toId,amountMinor, date/time. Use local calendar dates YYYY-MM-DD separately from ISO timestamps. Version constant in app independent from schemaVersion. No names as keys for identity.

## Storage and updates
Read and validate before use. A missing key starts an empty V2 document. If storage access fails, start temporary mode with a clear warning. If a write fails, keep the last valid document and pending changes in memory and offer JSON export. Show saved only after a successful write. Never automatically write temporary work back when storage becomes available. Users can export, reload, and use the normal confirmed restore flow when storage works. Preserve corrupt or unsupported bytes and expose a recovery state. Recheck revisions before writes and at restore confirmation. In a stale tab, retain recoverable local work for export and require reload/review before writes resume. Revision checking and storage events are best effort because localStorage has no cross-tab transactions. Test near-simultaneous writes and document the residual race. Avoid localStorage.clear().

Schema V2 adds `drafts.quick`, which stores currency, selected participant IDs, and the unfinished expense without a session ID. Quick Split creates the session and its first expense and clears this draft in one validated write. The ordinary setup and per-session expense drafts retain their existing shapes. Writing a New Session draft moves any older Quick Split setup in that slot into the existing Quick Split draft field. A Quick Split expense move rechecks eligibility, transfers the original record and removes the source in the same successful root write. A blocked or stale write leaves both records intact.

The V1-to-V2 migration validates V1 data, adds an empty Quick Split draft slot, and validates V2 before persisting anything. Loading keeps the original V1 bytes until the next successful save. Import accepts V1 or V2 and requires confirmation before merge or full replacement. Merge validates a complete proposal and checks the original storage snapshot before one write. Future schemas are rejected. v0.4.5 accepts V1 only. Keep a pre-upgrade V1 backup for downgrade. The website version remains independent of the schema version.

## Historical V1 implementation sequence

For new work, follow AGENTS.md and complete one approved level or task at a time.
1. Architect confirm file map, data contract and acceptance checklist.
2. Shell, tokens, icons, navigation and bilingual dictionaries.
3. Pure calculation engine and unit tests, including rounding edge cases.
4. Storage, schema validator, draft persistence, backup/restore and migration fixtures.
5. Session/people/expense workflows and autocomplete; correction and history.
6. Settlement, payment confirmation/undo, copy, completion and user guide.
7. Responsive/accessibility and error states; browser regression tests.
8. QA/revision, final report, owner real-device acceptance; separate deployment approval.
