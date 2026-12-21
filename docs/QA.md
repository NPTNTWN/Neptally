# QA and release gates — Neptally V1
Status — Stage 3 build 0.4.0 passed automated QA. Owner real-device acceptance is pending.

For small approved levels, run targeted checks on the changed behavior and report the results. Use independent agents and comprehensive QA for high-risk changes or major releases. The full matrix and rubric below apply to release qualification.

## Critical acceptance tests (all must pass)
| ID | Test | Expected |
|---|---|---|
| C01 | Equal 37.00/3 including payer, CNY and THB | 12.34 each nominal, 0.02 credit, payer effective 12.32, receive 24.68; net sum 0 |
| C02 | Payer excluded: 10.00/3; tiny 0.01/4 including payer | Credit recorded separately, warning and explicit acknowledgement or exact custom; no hidden surplus |
| C03 | Equal 60/3; one beneficiary; payer only; no beneficiaries | Correct exact allocation; no beneficiaries rejected |
| C04 | Itemized 120 all 4; beef 60 first 2; drinks 24 last 2; rice 16 all | Total 220; shares 64,64,46,46; zero credit; first payer receives 156 |
| C05 | Custom 80/60/40/20 of 200; mismatched sum, negative, invalid decimal, unsafe range | Exact valid; all invalid rejected; safe integer aggregates |
| C06 | Sample dinner: rice 4 by self shared self/Napas; beef 30 by self all; coke 6 by Napas shared Space/Ploy/Napas; taxi 20 by Space all | In Self, Space, Ploy, Napas order, shares 14.50, 14.50, 14.50, 16.50 and nets +19.50, +5.50, -14.50, -10.50. Total 60 |
| C07 | Record a partial and a manual off-suggestion repayment; try and cancel an overpayment, then explicitly confirm it; edit, delete and immediately undo an expense; undo a repayment; duplicate an expense | Balances recalculate exactly. Cancel leaves the ledger unchanged. Confirmed overpayment can create a reverse transfer. Immediate expense undo restores only its target while available in the current view. Repayments persist until explicitly undone. No duplicate IDs or unintended history changes |
| C08 | Add/deactivate/rename/archive/restore a contact; test duplicate names and reuse of a group with an archived member | Stable IDs and unchanged historical allocations and repayments. Archived members are skipped in group selection and remain in historical records. No orphan references |
| C09 | Draft setup/edit and new expense across navigation, refresh and close/reopen | Restored, not counted until Save; no lost committed data; discard confirmation |
| C10 | Use Save & add another; convert a named and an unnamed Quick Split; cancel and confirm with an edited name; settle, complete and reopen | Conversion uses the existing expense name or localized fallback, permits renaming and preserves the original expense when canceled. No duplicate saves. Open and settled states are separate. Completion requires an expense, zero debt and no pending draft. Financial changes require reopening |
| C11 | Switch default CNY/THB, EN/TH, theme; reload | Preferences persist, existing record currency and financial values unchanged |
| C12 | Backup export/restore round-trip; malformed/future schema, duplicate IDs, invalid refs/amounts; canceled restore | Valid round-trip; invalid/canceled import changes nothing; replacement confirmation and backup option |
| C13 | V1 migration and V2 round-trip with synthetic fixtures; corrupt or unsupported storage; blocked startup and quota failure; concurrent stale tab | Synthetic migration preserves IDs and allocations, and failed migration leaves input and storage intact. Restore accepts validated V1 and V2 backups and rejects unsupported future schemas. Temporary work after blocked startup or failed write has a clear unsaved warning and valid JSON export. Prior data survives and stale tabs cannot silently overwrite in tested scenarios |
| C14 | Mobile fixed nav, modal confirm/cancel, long lists, keyboard, small viewport | No forced scroll to confirm, no clipped controls or unintended actions; focus accessible |
| C15 | All scripted flows, console, user input with HTML-like text | No uncaught errors, no injection; valid input rendered as text |

## Additional checks
Repayment fixture for C07. With one person owing 10.00 and another owed 10.00, record 4.00 and verify 6.00 remains. Cancel a 7.00 overpayment and verify the same 6.00 remains. Confirm 7.00 and verify a 1.00 reverse transfer. For a manual off-suggestion case, use two debtors owing 10.00 and 5.00 and two creditors owed 10.00 and 5.00. Record 3.00 from the 10.00 debtor to the 5.00 creditor and verify 7.00 debt and 2.00 credit remain for those participants, with no overpayment warning.

Autocomplete partial case-insensitive matches (Ga/BBQ, Thai), <=4 unique results, keyboard/touch, selecting name never copies old bills. Saved groups, first visit clean, correct local dates including backdating, Simple and Detailed previews, exact copied text and clipboard fallback, Visual screenshot cards for settled and large groups, independent share language/theme and unchanged storage, loading/empty/offline/storage errors, bilingual guide/labels, readable contrast, long Thai labels, logo/favicon/icons local, credits/version consistent, static subpath and asset cache update. Test multiple sessions/currencies separately. Assert sum of net balances zero, each transfer positive, no self transfer, applying all suggestions zeroes all balances; property tests across randomized safe amounts and participant counts including edge cases. Assert original totals never include rounding surplus. Validate receipt credit display and warning. Test repeat clicks and no cross-session state leakage.

## Device and browser matrix
Automated Playwright Chromium, Firefox, WebKit; viewports approximately 320x568, 390x844, 768x1024, 1440x900; landscape and touch emulation. Windows Chrome/Edge, iOS Safari, Android Chrome, iPad Safari portrait/landscape and macOS Safari where accessible. Emulation does not prove actual device support. Owner checks actual phone, iPad, laptop before publication; document unavailable devices as unverified. Include keyboard, safe areas, scroll, import/export, clipboard and local storage. No guarantee of zero bugs.

## Score and evidence
| Category | Points |
|---|---:|
| Financial calculation accuracy | 30 |
| Functionality/data integrity | 25 |
| UX and accessibility | 20 |
| Mobile/browser compatibility | 10 |
| Visual consistency | 10 |
| Maintainability/documentation | 5 |
Each category scored from documented checks, not subjective confidence alone; record deduction and reason. Release requires >=90/100, all critical checks passed, no unresolved critical defects, actual device acceptance and owner approval. If real-device test not yet available, mark pending and do not claim release-ready. Max 3 automated fix/retest loops after initial test. QA report: build/commit, commands, browser/OS, pass/fail counts, evidence, defects severity/repro/expected/actual, fixes, remaining risks and release recommendation. No fabricated tests.

## Stage 3 evidence for 0.4.0

Independent functional QA and visual UX review used synthetic records on Windows x64 (NT 10.0.26300), Node 24.22.3 and Playwright 1.56.1. The Final Reviewer independently rechecked the unit results, browser status, screenshots and rubric.

| Command | Result |
|---|---|
| `npm run test:unit` | 35 passed. Covers integer money, tested distribution and repayment cases, schema-1 compatibility, overflow, and synthetic migrations. |
| `npm run test:e2e -- --output test-results/refined-final` | 99 passed. Chromium 141.0.7390.37, Firefox 142.0.1 and WebKit 26.0 each passed 33. |
| `npm run test:visual` | 48 Chromium captures. Eight screens at 390×844, 768×1024 and 1440×900 in light and dark. |

See [Playwright results](../test-results/refined-final/.last-run.json) and [browser screenshots](../test-results/ux-captures/). Unit fixtures cover C01–C06 and storage invariants. Browser workflows cover C02 and C04–C05 in the UI, then C07–C15 through the app, including the visible ¥/฿ amounts, exact outstanding totals, expense deletion with an edit draft, and WebKit keyboard, mouse and touch-emulated actions. All scripted C01–C15 cases passed.

The stabilization baseline passed 93 of 96 browser runs, plus the three targeted retests after correcting the C07 fixture from 9.00 to 12.00 outstanding after a 3.00 payment on 15.00. It fixed WebKit dialog focus return, warned before discarding an edit draft through expense deletion, and added the exact total outstanding. The refined UI initial run passed 92 of 99. The History row locator was updated, and the first focused retry exposed continuing WebKit menu dismissal. The second loop passed 99 of 99 after the mouse focus fix. A supplemental WebKit emulated tap reproduced a synthesized mouse focus change. The third loop preserved the menu through that event, added touch and THB assertions, and passed 99 of 99.

| Final reviewer category | Score | Evidence or deduction |
|---|---:|---|
| Financial calculation accuracy | 30/30 | Exact integer and allocation fixtures, rounding warning, partial and reverse payment checks |
| Functionality/data integrity | 25/25 | Drafts, stable identities, schema validation, backup and restore, storage recovery |
| UX and accessibility | 19/20 | Focus and keyboard workflows passed. Screen-reader interaction remains unverified. |
| Mobile/browser compatibility | 8/10 | Three-engine matrix passed. Physical-device keyboard, safe areas and native file/clipboard workflows remain unverified. |
| Visual consistency | 10/10 | Both palettes and all eight screens captured. Final review verified optional labeling, local icons, clearer control boundaries and the styled backup control. |
| Maintainability/documentation | 5/5 | Seven runtime files, no runtime dependencies, version and guides synchronized |
| **Total** | **97/100** | Automated quality threshold reached |

Owner acceptance on the actual phone, iPad and laptop is the remaining release gate, followed by separate publishing approval. Near-simultaneous writes remain a known limitation of browser storage. Cold offline launch and the live hosting check remain outside this local QA run. For rollback, export JSON first and use a schema-1 build on the original browser origin. Restore only after reviewing the replacement preview.

## Local evidence for 0.4.6

`node --test tests/*.test.js tests/direct-launch.browser.js` passed 38 unit tests and two direct-launch workflows in installed Chrome on Windows. Tests used synthetic data and covered V1 migration and V2 restore, Quick Split drafts and atomic save, equal/custom/itemized calculations, repeat entry, partial repayment, Simple and Detailed previews, and clipboard success and rejection. `node tests/build-direct-launch.js --check` passed.

The targeted hosted browser runner was stopped after it produced no results. The hosted three-engine matrix, release score and owner device acceptance are pending for 0.4.6. Keep a V1 snapshot if a downgrade to v0.4.5 may be needed, since that build cannot open or restore V2 data.

## Local evidence for 0.4.10

Batch A and B checks used synthetic records. The financial and storage unit suite passed 38 tests. Targeted Chromium runs passed 10 Help, History, Settings and currency checks and 15 Help, History, Settings and recovery checks. Eight targeted WebKit checks passed, followed by two checks of the final deletion and edit changes. The generated bundle consistency check and `git diff --check` passed. These results do not constitute full release qualification.

Firefox is unverified: Playwright failed to create a page before the application loaded. Physical-device acceptance remains pending. The optional Home help link may reappear after all retained activity is deleted; the owner accepted this limitation. A bounded run using an existing local server exited normally after managed-server runs did not exit promptly; the underlying cleanup issue remains unconfirmed.

## Local evidence for 0.4.11

Targeted checks used synthetic records. The financial and storage unit suite passed 38 tests; Chromium passed 12 component and regression checks, four final contact checks and a Thai deletion check. WebKit passed eight targeted checks. Firefox and physical-device testing remain unverified. The generated bundle consistency and `git diff --check` passed. These checks do not constitute full release qualification.


## UI component checks
For future UI changes, verify the component standards in [SPEC.md](SPEC.md#ui-component-standards), including equivalent control dimensions, growing rows and content, English/Thai wrapping, keyboard focus and touch states. Check navigation, disclosures, dialog warnings and financial values at relevant narrow and wide sizes without clipping.

## Local evidence for 0.4.12

Targeted checks used synthetic records. The financial and storage unit suite passed 38 tests. Fourteen final Chromium and WebKit Help checks passed; an earlier combined run passed 20 Help and component checks across both engines. Firefox and physical-device testing remain unverified. WebKit emulation does not establish behavior on a physical iPhone. Generated-bundle consistency and `git diff --check` passed. These checks do not constitute full release qualification.


## Sharing image checks
Use synthetic sessions to verify Detailed text, full-length Visual PNG exports, image clipboard rejection with download fallback, and edit-after-repayment balances. Check share language and theme separately from site settings.

## Backup merging
Use synthetic backups to check additive and repeat merge, session exclusions and conflict choices, explicit profile mapping, draft protection, cancellation, stale snapshots and failed writes. Verify that replacement still restores the complete backup after explicit confirmation.
