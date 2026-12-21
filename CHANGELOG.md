# Changelog

## 0.4.16 — Multi-device, UI and sharing improvements

- Added backup merging with session selection, conflict review and profile mapping for moving data between devices.
- Refined responsive layouts, participant controls, settlement details and English and Thai wording.
- Added spending summaries and numbered expenses, plus Settlement, Spending and combined image sharing with independent language and theme choices.

## 0.4.15 — Visual hierarchy and layout

- Refined shared layout, action alignment and settlement hierarchy.

## 0.4.14 — Data and multi-device

- Added local backup merging with session selection, conflict review, and explicit profile mapping. Full replacement remains available.

## 0.4.13 — Sharing and editing

- Simplified Detailed summaries and added local Visual PNG saving and copying.
- Added copy confirmation and direct expense-management actions on Settlement.

## 0.4.12 — Design consistency

- Refined shared touch, keyboard, hover and responsive component states.
- Updated the Help Center with task cards, compact FAQs and visual tutorials.

## 0.4.11 — Interface polish

- Refined Settings preferences, Help navigation, deletion summaries and People actions.

## 0.4.10 — Help and everyday usability

- Added a bilingual task-based Help Center, optional empty-home introduction and guarded shortcuts.
- Added History management menus and contextual deletion summaries.
- Replaced Settings preference dropdowns with accessible segmented controls.

## 0.4.9 — Natural Thai & microcopy

- Refined Thai interface wording and context-specific labels while preserving English and both guides.
- Clarified repayment and rounding warnings in Thai.

## 0.4.8 — Clarity and mobile polish

- Fixed autocomplete tap-through, added viewport-aware floating suggestions and kept theme and language shortcuts on subpages.
- Restored WebKit date sizing, aligned mobile actions and dialogs, and improved focus states and financial color contrast.
- People reveals its contact form on demand. Settlement prioritizes totals, transfer actions and sharing, with advanced options expandable.
- Share summary adds a Visual screenshot card and independent theme and language controls alongside Simple and Detailed text.

## 0.4.7 — Everyday usability

- Added contextual Back headers, a mobile Save bar, draft cards, and more reliable touch autocomplete.
- Saved Quick Splits open at Settlement. Convert a bill to a session or move it into a compatible session in one validated write.
- Quick Split and New Session drafts recover independently. Potential duplicate bills require confirmation.
- Record partial payments from suggested transfers and get more specific form validation messages.

## 0.4.6 — Quick Split and expense entry

- Quick Split uses one form, recovers unfinished drafts from Home and saves the bill and session together before opening Settlement.
- Storage schema V2 adds the Quick Split draft and accepts validated V1 and V2 backups.
- Save & add another keeps the previous eligible payer and editable date. Itemized entry has compact cards, selection shortcuts and a running total.
- Share summary previews Simple and Detailed text before copying, with a selectable preview if clipboard access is denied.

## 0.4.1 — Settings refinement

- Grouped Settings into Profile, Preferences, Data & Backup, and Support.
- Preferences save immediately. Profile editing and backup actions provide feedback without changing existing records or draft currencies.

## Unreleased — V1 planning
- Stage 1: product decisions, prototype 0.1 and 0.2, user feedback; no production implementation.
- Stage 2 approved the seven-file architecture, financial rules, storage safeguards, bilingual help and QA gates.
- Stage 3 planning recorded the owner’s decisions on repayments, Quick Split conversion, completed-session edits, temporary storage, groups, undo, schema version 1 and the Neptune logo.

## 0.3.0 — Stage 3 development

- Added the seven runtime modules, the Midnight Ocean bilingual app, the local Neptune logo, and development-only unit and Playwright test tooling.
- Added expense and repayment calculations, schema-1 backup and restore, revision conflict handling, and temporary work with JSON export.

## 0.4.0 — Stage 3 refinement

- Restored a compact Overview with separate starting cards, session totals and statuses, avatar chips, and local Lucide icons.
- Separated session controls from Settlement. Added overflow actions, participant and balance disclosures, and ¥/฿ amounts with currency codes in settings and copied summaries.
- Added the total still to pay and a warning before deleting an expense with a pending edit. Repaired dialog focus return and overflow pointer activation in WebKit.
- Added a reproducible mobile, tablet and desktop capture script for light and dark themes. The seven runtime files and schema version 1 are retained.

## 0.4.5 — Mobile polish

- Refined payment confirmation, navigation, forms and settlement presentation.

## 0.4.4 — UI consistency

- Refined Home, setup, expense, session, history and settlement presentation, with shared profile editing and action notifications.

## 0.4.3 — Mobile stability

- Improved mobile form sizing and keyboard detection, and removed Back buttons from the main tabs.

## 0.4.2 — Mobile compatibility

- Attempted to fix overlapping date inputs on iPhone.
- Added version-based CSS and JavaScript cache busting.
