# Neptally V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status** — Historical Stage 3 implementation plan. Follow AGENTS.md for new work and approval of each level. This plan records the owner’s V1 decisions and Prototype 0.2 refinement.

**Goal:** Deliver a mobile-first, local-first EN/TH shared-expense splitter with correct integer-money allocation, recoverable local storage, and accessible settlement workflows.

**Architecture:** Keep the approved seven runtime files and a one-way dependency graph: `app.js` coordinates UI state; `expenses.js` owns setup/expense forms; `calculations.js` is pure financial logic; `storage.js` validates and persists the whole namespaced document; `language.js` provides EN/TH copy and safe formatting. Every mutation follows validate -> derive -> persist -> render, and rendering never treats user strings as HTML.

**Tech Stack:** Plain HTML, CSS, and browser ES modules; browser `localStorage`; local SVG assets; Node built-in test runner and Playwright as development-only tools after owner approval. No framework, backend, build step, CDN, or runtime network dependency.

**Spec:** `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/QA.md`, `docs/MAINTENANCE.md`, and `docs/USER-GUIDE.md`

## Global Constraints

- Keep exactly the seven approved runtime files: `index.html`, `style.css`, `app.js`, `expenses.js`, `calculations.js`, `storage.js`, and `language.js`.
- Store and calculate money only as safe integer minor units; never divide by 100 or otherwise use floating point for money.
- CNY and THB are the only currencies. One currency is fixed per session once its first expense or payment is saved.
- Preserve stable IDs and historical allocations. Archived contacts and inactive roster members must never orphan historical records.
- Persist one versioned `neptally:data` document. Validate before any load, write, migration, or restore; never silently reset unsupported or damaged data.
- Insert names, imported text, and descriptions with safe DOM APIs and `textContent`; do not render untrusted HTML.
- All static UI copy is available in English and Thai. User-entered names remain unchanged.
- Use local assets and relative URLs; support a static subpath and hash routing. Do not add runtime packages or network calls.
- Mobile controls must respect safe areas, dynamic keyboards, focus order, and viewport-centered dialogs.
- Do not create commits unless the owner separately authorizes local commits. Do not publish or push without separate owner approval.

## Recommended approach and UX baseline

The documented static ES-module design is the sole suitable implementation approach. A framework/backend would violate the dependency and local-first constraints; a monolithic script would contradict the approved seven-file architecture and make financial/storage testing riskier.

Use the documented Midnight Ocean tokens, centered adaptive desktop layout, sticky compact header, and fixed mobile bottom navigation. The header places the local planet logo at left and theme, EN/TH, and Settings at right. On first load, choose Thai only when the browser language begins with `th`; otherwise choose English. Choose the current system light/dark appearance once, then persist explicit user choices. Default new sessions to CNY.

### Approved product decisions and implementation details

1. Save one Quick Split bill as `kind: "quick"` and open settlement. Add expense opens conversion. Save & add another commits the first bill before opening the same prompt. Prefill the session name with the original expense description or its localized generic label if blank. The user can rename it. Confirmation updates the existing session in place and opens the next expense form. Cancellation preserves the saved bill and settlement.
2. Completed sessions allow review and name/date edits. Require explicit Reopen before adding, editing, deleting or undoing expenses or repayments, changing the active roster, or deleting the whole session.
3. Users can confirm a suggested repayment or manually record a partial or off-suggestion payment between distinct session members, including historical members. Validate the positive amount with checked arithmetic. Warn and require explicit confirmation if it exceeds the lesser of the sender’s current debt and the recipient’s current credit, treating either missing balance as zero. Recheck the ledger and confirmation before commit. Confirmed overpayments may produce reverse transfers.
4. If a nonempty draft already exists, starting a new/edit/duplicate expense presents Resume, Discard (with confirmation), or Stay; it never overwrites the existing draft.
5. Set `currencyLockedAt` when the first expense or repayment is committed to the session. Keep it locked even if that record is later deleted. A different currency requires a new session.
6. When an itemized/equal split needs a payer-surplus acknowledgement, a “Use exact amounts” action retains people but requires the user to enter a fresh By Amount allocation. It does not invent a conversion from upward-rounded shares.
7. A description/date-only edit preserves the saved allocation, policy ID, shares, credits, and payments exactly. Allocation inputs changing causes a new allocation calculation under the original policy ID.
8. Saved groups are optional named member-ID lists with simple create, rename, reuse and delete actions. Applying a group skips archived members with a visible count. Archiving preserves group membership and all historical financial references.
9. Offer immediate Undo after confirming deletion of an expense. Hold one deleted expense and its session ID in memory for the current view. Clear the action after use, dismissal, leaving the view, another expense deletion or document replacement. Undo preserves repayments and unrelated records. Repayment undo remains a separately confirmed action.
10. When storage access fails at startup, allow temporary work in memory with a clear warning and JSON export. A failed write keeps the last valid state and pending changes in memory and offers the same export. Show saved only after a successful write. Warn about losing temporary work on reload or close. Resume persistent work via reload and confirmed restore of an export when storage works. Corrupt and unsupported data stay intact. Stale tabs retain work for export and require reload and review before writing again.

## File structure and responsibilities

| Location | Responsibility |
|---|---|
| `index.html` | Semantic application shell, no-JS fallback, header/nav roots, live region, and modal root. |
| `style.css` | Design tokens, responsive/safe-area layout, component states, focus visibility, keyboard-safe scrolling, light/dark palettes. |
| `app.js` | Boot/load state, hash navigation, Home/People/History/Settings/guide, modal controller, session summary/settlement rendering, and mutation coordination. |
| `expenses.js` | Setup, roster, draft, expense, itemized, autocomplete, edit/duplicate/delete form workflows. |
| `calculations.js` | Strict parsing, allocation, integer checks, ledger derivation, and deterministic transfer suggestions; no DOM or storage. |
| `storage.js` | Schema normalization/validation, atomic root-document writes, drafts, backup/restore, migration dispatch, revision/stale-tab handling. |
| `language.js` | EN/TH dictionaries, localized static labels/dates, and integer-safe currency/text formatting. |
| `assets/logo.svg`, `assets/icons/`, license notice | Recreated minimal Neptune SVG and favicon in the approved Midnight Ocean identity and only the locally used Lucide SVGs with their license. |
| `tests/calculations.test.js`, `tests/storage.test.js`, `tests/e2e/` | Synthetic Node and Playwright regression coverage; no personal records. |
| Development-only `package.json`, lockfile, `playwright.config.js` | Reproducible test/server commands after approval; no runtime dependency. |

## Data contract

`neptally:data` contains `{ schemaVersion: 1, revision, preferences, people, groups, sessions, drafts }`. Dates selected by users remain local `YYYY-MM-DD`; event timestamps use ISO strings. App version stays independent of `schemaVersion`.

- `preferences`: `{ selfPersonId, language, theme, defaultCurrency }`. The self person’s `name` is the editable profile name; a blank self name renders only the localized self label, while saved contact names are nonempty and never used as keys.
- `people`: `{ id, name, archived, createdAt, updatedAt }`. `archived` hides a global contact from new choices; session `inactiveIds` separately controls future use in that session.
- `groups`: `{ id, name, memberIds }`, with unique stable IDs and only valid person references.
- `sessions`: `{ id, kind, name, currency, currencyLockedAt, eventDate, status, memberIds, inactiveIds, expenses, payments, createdAt, updatedAt, completedAt }`. `status` is `open` or `completed`; settlement is derived, not conflated with status.
- `expenses`: `{ id, description, expenseDate, payerId, method, totalMinor, allocation, policyId, acknowledgement, createdAt, updatedAt }`. `allocation` stores historical source inputs plus derived `{ nominalShares, roundingCreditMinor }`; itemized entries retain each item allocation. Committed allocations are re-derived during validation and must match their stored values.
- `payments`: `{ id, fromId, toId, amountMinor, paymentDate, createdAt }`; an actual positive payment between distinct valid session members, including partial/off-suggestion/overpayment corrections, with checked aggregate arithmetic.
- `drafts`: one setup draft plus `bySessionId` raw form drafts. Drafts never affect ledgers; they preserve structured in-progress strings but must be structurally safe to reload/export.
- Immediate expense undo is in-memory UI state and is omitted from `neptally:data` and JSON exports.

### Financial invariants

- Parse only strict decimal strings with at most two fractional digits. Expense and item totals are positive; custom shares are nonnegative and sum exactly to the total; every allocation has a beneficiary.
- Keep the approved `MAX_EXPENSE_MINOR = 100,000,000` (1,000,000 CNY/THB). Apply checked safe-integer addition/subtraction/multiplication to every intermediate sum, nominal total, rounding credit, person ledger, payment aggregate, and import validation accumulator; reject the mutation before writing if any result is unsafe.
- For equal splits, calculate `q` with integer quotient/remainder (not `totalMinor + beneficiaryCount - 1`), check the multiplication before deriving `roundingCreditMinor = beneficiaryCount * q - totalMinor`, and give that credit to the original payer even if excluded. For itemized expenses apply the rule per item and aggregate. Custom allocation has zero rounding credit.
- Derive each person’s net as `paid - nominalShare + roundingCredit + paymentsSent - paymentsReceived`. Require a zero total net, and require `sum(nominal shares) - sum(rounding credits) = sum(original totals)`.
- Require a visible acknowledgement when a single expense would reimburse its payer above that expense’s actual total (`payer rounding credit > payer nominal share`). The acknowledgement is bound to the precise saved allocation.
- Suggested transfers match the largest debtor with the largest creditor; ties use stable ID order. Every transfer is positive, never self-directed, and must zero the derived ledger when applied.

## Review Focus

1. A tiny/excluded-payer equal allocation can reimburse the payer above the bill; block save until its exact allocation acknowledgement is recorded.
2. Cumulative nominal shares, credits, payments, and ledger updates can overflow even if original expense totals do not; reject before every unsafe intermediate operation.
3. Invalid backups leave the current document unchanged. Failed writes preserve stored data and keep the validated pending work available for temporary JSON export.
4. A storage event or stale confirmation can otherwise overwrite another tab; recheck the revision immediately before every write/restore and preserve the local draft for review.
5. User strings that look like HTML, very long Thai labels, and keyboard-open mobile dialogs must remain readable, safe, and operable.

## Measurable acceptance criteria

1. C01–C06 pass in integer minor units, including the exact C06 order: Self, Space, Ploy, Napas; all nets sum to zero and no rounding surplus is added to original totals.
2. Payer-excluded `10.00 / 3` and `0.01 / 4` show the over-reimbursement confirmation; decline prevents the commit, acknowledgement persists with that allocation, and exact custom amounts have zero credit.
3. A Quick Split saves one bill and opens settlement. Conversion prefills the expense name, permits renaming, and preserves the original bill on cancel. Verify both Add expense and Save & add another and confirm repeat clicks create one record per action.
4. Draft setup/edit/expense input survives navigation, refresh, and reopen when storage is available; it is excluded from all totals and needs confirmation before a destructive discard.
5. Contact and roster changes and group reuse preserve stable historical references. Applying a group skips archived contacts. Immediate expense undo restores only the deleted expense and preserves recorded repayments.
6. Completion requires at least one saved expense, no pending draft, and zero outstanding balance. Financial changes require reopening. Partial and manual repayments update the ledger. Canceling an overpayment warning leaves it unchanged. Explicit confirmation records the actual amount and can produce a reverse transfer.
7. Schema-1 backups round-trip. Synthetic migration fixtures preserve IDs and allocations and failed migrations preserve stored data. Invalid and canceled restores leave prior data intact. Blocked startup and failed writes support temporary work and valid JSON export with a visible unsaved warning. Corrupt, unsupported and stale storage paths preserve prior records.
8. EN/TH, theme, and default-currency preferences persist independently; existing currency/financial values do not change.
9. At 320x568, 390x844, 768x1024, and 1440x900, modal focus returns to its trigger, primary actions remain reachable with an open keyboard, and HTML-like user input renders literally.
10. Node calculation/storage tests and Chromium/Firefox/WebKit Playwright workflows report actual commands and results. Release remains blocked until all C01–C15 pass, QA scores at least 90/100, and the owner completes real-device acceptance.

## Implementation tasks (after explicit approval)

### Task 1: Establish the static shell and development test baseline

**Files:** Create `index.html`, `style.css`, a minimal `app.js` boot module, local asset locations/license notice, development-only package/test configuration, and initial synthetic browser fixtures.

**Interfaces:** `index.html` loads only `app.js`; `app.js` is the sole boot entry. No runtime import may depend on a package or remote URL.

- [ ] Write a failing static browser smoke test for the semantic Home shell, local logo/favicon/icon URLs, relative subpath behavior, landmarks, and visible no-JS/loading fallback.
- [ ] Add the minimal working shell/boot module, the recreated Neptune SVG and local licensed icons, relative asset references, hash-route targets, and accessible landmark/navigation structure.
- [ ] Add Midnight Ocean light/dark tokens, adaptive layout, safe-area padding, visible focus, fixed mobile navigation, and modal layout primitives.
- [ ] Add a development-only Node/Playwright configuration and static local HTTP command; record the actual supported Node/tool versions and lockfile only after approval.
- [ ] Run the initial local server and browser smoke test; record actual results rather than treating the proposed commands as verified.

### Task 2: Implement and test pure financial calculations

**Files:** Create `calculations.js`; create `tests/calculations.test.js` and synthetic fixtures.

**Interfaces:** Export `parseMinor`, `allocateEqual`, `allocateCustom`, `allocateItems`, `deriveLedger`, and `suggestTransfers`. Inputs/outputs use safe integer minor units and stable IDs only.

- [ ] Write failing C01–C06, malformed-input, overflow, deterministic-tie, and generated safe-range ledger tests.
- [ ] Implement strict parsing and checked integer helpers first, then allocation/ledger/transfer functions without DOM or storage access.
- [ ] Verify all fixtures, conservation invariants, transfer application, and payer-surplus acknowledgement predicate with the Node test runner.

### Task 3: Implement schema validation and recoverable storage

**Files:** Create `storage.js`; create `tests/storage.test.js` and synthetic V1, migration and import fixtures.

**Interfaces:** Export `createEmptyDocument`, `validateDocument`, `loadDocument`, `saveDocument`, `exportDocument`, `prepareRestore`, and `applyRestore`. Validation calls the pure calculation checks from Task 2.

- [ ] Write failing tests for absent, corrupt, unsupported and blocked storage, schema-1 round trips, invalid imports, duplicate IDs and references, write failures, drafts, and stale revisions. Use a synthetic migration fixture to verify ordered copy-based migration, preserving IDs and allocations, and rejecting failed steps without mutating input or storage.
- [ ] Implement collision-checked stable IDs, validation and single-document writes with revision checks. Use test-only source versions and steps to exercise the migrator. The production loader supports schema 1 and rejects unsupported versions.
- [ ] Implement full-replace restore preview/pre-backup flow, rechecking the current revision at confirmation; handle `storage` events by marking state stale rather than overwriting another tab.
- [ ] Verify blocked startup and failed writes enter temporary mode with unsaved status and JSON export. Verify stale, corrupt and unsupported cases preserve the stored bytes and require recovery or review. Ensure storage recovery never writes temporary work automatically.

### Task 4: Implement app coordination, navigation, language, settings, and accessibility primitives

**Files:** Create `language.js`; extend `app.js`, `index.html`, and `style.css`; add browser tests for shell behavior.

**Interfaces:** `app.js` owns the in-memory validated document, route state, mutation coordinator, and modal API. `language.js` exports `t`, integer-safe `formatMinor`, and date/static-label formatters.

- [ ] Write browser tests for empty startup, Home/People/History/Settings hash navigation, logo/Home and Back behavior, first-visit defaults, language/theme persistence, and focus restoration.
- [ ] Implement safe rendering helpers and a viewport-centered modal controller with initial focus, tab handling, Escape/cancel behavior, and focus return.
- [ ] Implement localized static copy, bilingual guide, profile/settings, footer/app version, error/loading/empty/offline advisory states, and static subpath-safe routing without rendering user data through `innerHTML`.
- [ ] Verify long Thai copy, keyboard use, contrast/focus states, and small-viewports in each configured browser.

### Task 5: Implement people, sessions, drafts, and expense workflows

**Files:** Create `expenses.js`; extend `app.js`, `style.css`, `storage.js`, and end-to-end fixtures/tests.

**Interfaces:** `expenses.js` consumes validated state and callbacks from `app.js`, calls only Task 2 calculation APIs, and returns proposed state changes for Task 3 persistence.

- [ ] Write browser tests for setup constraints, active/inactive roster behavior, duplicate names, archive/restore, simple group creation and reuse with archived contacts, autocomplete ranking, and draft collision/discard behavior.
- [ ] Implement Quick Split/New Session setup with local-today defaults, at least two active participants, optional self participation, separate draft scopes, and inline contact additions. Default the payer to the last eligible payer, otherwise self then the first eligible person.
- [ ] Implement equal/custom/itemized forms: all active people selected for equal split, explicit one-person support, live integer shares, item-derived total without a separate bill field, payer choice, localized description fallback, and surplus confirmation.
- [ ] Implement autocomplete as local retained-data-only, Thai-safe case-insensitive substring matching, de-duplicated top four ranking by recency then frequency, keyboard/touch selection that inserts only text, and no retained suggestion source after session deletion.
- [ ] Implement save, Save & add another, edit, duplicate, and confirmed expense deletion with immediate in-memory undo. Test the existing-name prefill, user rename and cancellation for both Quick Split conversion entry points.
- [ ] Verify C07–C11 with saved payments/history unaffected by roster and description/date-only changes.

### Task 6: Implement settlement, history, payments, completion, and copy summary

**Files:** Extend `app.js`, `expenses.js`, `language.js`, `storage.js`, `style.css`, and settlement browser tests.

**Interfaces:** Settlement consumes only `deriveLedger` and `suggestTransfers`; payment operations create stable `Payment` records and persist through the shared mutation coordinator.

- [ ] Write failing browser tests for positive non-self transfers, suggested/partial/off-suggestion/overpayment confirmation, payment undo, correction-generated reverse transfers, completed/open separation including permitted name/date edits, history filters, review/reopen/delete confirmation, and clipboard fallback.
- [ ] Render paid, share, credit, net, and payment figures and deterministic remaining transfers. Use a centered modal to confirm suggested or manual repayments and repayment undo. Require explicit confirmation for an overpayment and recheck before committing.
- [ ] Implement completion/reopen guardrails and a localized selectable-text summary containing name, date, currency, totals, rounding note, remaining transfers, and recorded payments without exposing unescaped user strings.
- [ ] Verify C07, C10, C14, and all ledger/transfer invariants through end-to-end flows.

### Task 7: Execute independent QA, repair bounded defects, and update evidence

**Files:** Extend tests/fixtures and documentation only as justified by verified behavior; update `README.md`, `CHANGELOG.md`, and `docs/MAINTENANCE.md` after actual implementation facts exist.

- [ ] Run the agreed Node unit suite, Playwright Chromium/Firefox/WebKit suite, viewport/touch checks, static subpath test, and negative storage/import scenarios.
- [ ] Run an independent QA pass using a separate reviewer context when available. Record commands, pass/fail counts, evidence and reproducible defects. The Developer addresses defects and the Final Reviewer verifies fixes and applies the QA rubric. Disclose any fallback to separate role passes in a shared context.
- [ ] Allow at most three automated developer fix/retest loops after the initial QA pass; rerun affected and critical regression tests after each loop.
- [ ] Produce the final QA/reviewer report with remaining risks, rollback/recovery instructions, real-device checks still needed, and release readiness. Do not publish.

## Local workflow

Use the commands in `README.md` for local HTTP serving, Node and Playwright tests and the screenshot matrix. See `docs/QA.md` for recorded results, environment and artifacts.

## Remaining risks and gates

- Checked safe-integer arithmetic and preview/confirmation tests are critical to allocation, repayments and storage integrity.
- Revision checks reduce stale writes. Near-simultaneous localStorage writes can still race because there are no cross-tab transactions.
- Actual phone, iPad and laptop acceptance is required before release. Local subpath tests precede any separately approved live hosting check.

## Approval gate

The owner approved implementation. Release requires all C01–C15 critical tests passing, a QA score of at least 90/100, no unresolved critical defects, actual-device acceptance and separate owner approval to publish. The initial QA pass may be followed by at most three automated fix/retest loops. Current evidence lives in `docs/QA.md`.
