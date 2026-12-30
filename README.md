# Power Lab — Statistical Power & Sample Size

**Attribution:** An Axorient product (`info.axorient@gmail.com`)  
**Validation Status:** `Implemented — Unvalidated (Stage 3 pending)`  
**Primary delivery:** Static, browser-based application (no backend, no auth/DB, no runtime CDN dependencies; local Archivo/Figtree fonts only).

## Directory Structure
- `docs/` — Canonical governing docs (`powerlab_brief.md`, `powerlab-project_instructions.md`, `statistical_methods_register.md`, `validation_plan.md`, `interpretation_and_warnings.md`, `decisions_log.md`)
- `assets/axorient/` — Approved AXORIENT SVG lockups (`axorient-lockup-1-capitals.svg`, `axorient-lockup-3-stacked.svg`, `axorient-mark.svg`) and brand guide
- `lib/fonts/` — Local WOFF2 fonts (`Archivo-Variable.woff2`, `Figtree-Variable.woff2`) and SIL OFL licence notices
- `src/engine/` — Locked Stage 2 calculation engine (do not alter math)
- `src/ui/` — Stage 4–6 UI shell, tokens, and reporting helpers

## Guardrails
- Preserve `Implemented — Unvalidated (Stage 3 pending)` across all UI copy, reports, and exports until pinned Stage 3 runs (R `pwr`, Python `statsmodels`, G*Power) are recorded.
- Keep `PL-PROP-2-01` Cohen's `h` primary and unpooled normal approximation distinct; never cite Wilson (1927) for power.
- Label R/Python code exports as unverified reference templates until Stage 3 runs are recorded.
- Do not redraw or approximate AXORIENT SVG logos.
