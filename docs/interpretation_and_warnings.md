# Power Lab — Interpretation & Warnings

## Stage 5 Draft & UI Styling Rules
- Status badge `Implemented — Unvalidated (Stage 3 pending)` must remain visible across UI copy, Markdown/text reports, and exports until Stage 3 runs are recorded.
- Warning rules distinguish methodological advisories (`W-CLUSTER-01`, `W-ATTRIT-01`, `W-PROP-01`, `W-ANOVA-01`) from neutral design choices (`W-ALPHA-01`, `W-POWER-01`, `W-EFFECT-01`); never style user choices as red errors.
- `PL-PROP-2-01` keeps Cohen's `h` primary and the unpooled normal approximation distinct; Wilson (1927) applies only to confidence intervals, never to power.
- Exported R/Python snippets remain labelled as unverified reference templates until pinned validation runs are logged.
