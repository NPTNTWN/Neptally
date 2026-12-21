# AGENTS.md — Neptally project rules

## One approved level at a time

The user is the product owner. Work only on the level or task they explicitly approve. Read `docs/SPEC.md`, `docs/ARCHITECTURE.md`, and `docs/QA.md` first. Use `docs/MAINTENANCE.md` to locate relevant files.

Keep HTML, CSS, and JavaScript simple and readable for a beginner. Before changing any website code, keep a separate copy of the working project folder outside version control. Keep personal records and credentials out of version control. Modify only files relevant to the approved task. Get approval before introducing any new technology, dependency, or architectural change.

Preserve existing behavior, financial accuracy, UI identity, and user data compatibility. Use integer money arithmetic and preserve historical allocations and rounding. Validate stored and imported data, preserve stable IDs, and keep damaged or unsupported records intact. Render untrusted text safely. Maintain English and Thai UI, accessible controls, and licensed assets. Get separate approval for destructive operations, real user data access, local commits, remote repository creation, pushing, or publishing.

## Testing and handoff

Run targeted tests for the affected behavior on small changes. Reserve independent agents and comprehensive QA for high-risk changes or major releases. For schema or financial changes, verify migration or calculation regressions as applicable. Follow `docs/QA.md` for release checks and the three-loop limit. Report actual test results only.

Finish with a concise summary of changes, modified files, test results, and remaining issues. Stop so the owner can manually test and approve the result. Wait for explicit approval before beginning the next level or publishing to GitHub.

## Token-Efficient Development

Implement approved specifications directly. Inspect only relevant files, reuse existing components, and avoid unrelated audits, refactoring, or scope expansion. Preserve financial accuracy, data integrity, and privacy safeguards.

Run only essential targeted tests and retest affected checks after fixes. When visual verification is needed, limit it to two representative captures. Make one reasonable recovery attempt if testing tools fail. Stop once acceptance criteria are met, and report changes, results, limitations, and elapsed time concisely. Never publish without owner approval.

## Development versions

Use a local development version such as 0.4.16-dev.1, incrementing the dev number for each completed refinement batch. Keep app version metadata and cache identifiers consistent; do not change the storage schema version for an app version update.
