# Power Lab — Decisions Log

| Date | Decision | Rationale | Status / follow-up |
| --- | --- | --- | --- |
| 2026-12-30 | Product name: Power Lab; descriptor: Statistical Power & Sample Size | Clear, memorable and broad enough for intended methods | Accepted |
| 2026-12-30 | Stage 5 interpretation, reporting & warning rules drafted (`src/ui/reporting.js`, `src/ui/reporting.css`) | Added plain-language templates, `W-CLUSTER-01` / `W-ATTRIT-01` / `W-ANOVA-01` / `W-PROP-01` advisories, choice-note styling, and non-chart curve summaries while keeping `src/engine/` untouched | Implemented — Unvalidated (Stage 3 pending) |
| 2026-12-30 | Stage 6 branding integration & visual polish aligned to AXORIENT guidelines | Applied shared purple/charcoal/teal tokens, local `lib/fonts/` rules, SVG asset constraints, report header badges, and advisory/choice styling; `src/engine/` untouched | Implemented — Unvalidated (Stage 3 pending) |

| 2026-12-30 | Stage 5 method audit documented in `docs/stage5_method_audit.md` | Source review identified tail-integration, normal-tail, target-power domain, one-sided direction and cluster-unit issues not covered by the initial benchmark set | Open; remediate and verify before release |
| 2026-12-30 | Require target power > alpha in all four sample-size solvers | Prevent mathematically incoherent targets at or below the Type I error rate | Implemented; CI boundary checks pending |
| 2026-12-30 | Widen noncentral-t integration interval and increase Simpson resolution; add stable normal and noncentral-F upper-tail calculations | Improve tail behaviour, especially at df = 1, and avoid subtracting a near-one CDF for power | Implemented; independent tail regression checks pending |
| 2026-12-30 | Restrict cluster inflation on paired t-test | Paired method counts complete pairs; generic adjustment is currently specified in individual analysis units | Implemented in UI and code-generation guard; browser verification pending |
| 2026-12-30 | Validate adjustment base units as positive integers and cluster-rounding flag as Boolean | Prevent ambiguous analysis units and implicit truthy coercion | Implemented; CI boundary checks pending |

| 2026-12-30 | Remove generic DEFF adjustment from the four active calculators | Pooled-total inflation and cluster rounding do not preserve group-specific allocation and cannot solve few-cluster inference; the simple multiplier could be misread as a cluster-trial calculation | Implemented; browser verification pending |

| 2026-12-30 | Implement `PL-TT-ONE-01` one-sample t-test | Uses signed standardised difference and explicit greater/less/two-sided alternatives; validated against the same noncentral-t framework as one-sample t power references | Implemented; selected pinned R/Python, browser and generated-code CI checks passed; broader review remains open |

| 2026-12-30 | Implement `PL-TT-WELCH-01` as a two-sided Welch-Satterthwaite/noncentral-t approximation | Inputs are mean difference and separate group SDs; use powerSurvEpi and SciPy references; explicitly label the noncentral-t distribution as an approximation | Implemented; pinned reference and code-generation checks pending |

| 2026-12-30 | Implement `PL-PROP-PAIRED-01` using conditional exact McNemar inference | Inputs are joint discordance probabilities p12/p21; use Exact 3.3 CM with square two-sided convention and an independent SciPy conditional-binomial enumeration | Implemented; pinned reference and generated-code checks pending |

## January 1, 2027 reconciliation
| Decision | Note |
|---|---|
| Two proportions use the pooled-variance z-test | Supersedes earlier Cohen's h entries |
| Calculation reference for two proportions is SAS/STAT documentation | Formula checked against it |
| US spelling; no method codes on the page | |
| All rights reserved | See LICENSE |
| Development warning sits in the README | Review status stays on About and in reports |
| planned_method_specifications.md archived | Superseded by expansion_architecture.md |
| Batch 03 design effect applies to the three One group calculations only | Group comparisons need per-group worked values first |
| Batch 04 takes no precision credit for repeating the same clusters | Cluster autocorrelation is rarely known at planning time |
| 2027-01-02 | Chi-square: two separate methods, independence and goodness of fit; w entered directly | Different questions, inputs and degrees of freedom (owner) |
| 2027-01-02 | Matched distinct pairs: an option in the paired t-test and McNemar, no new formula; incomplete-pair loss entered per pair; version 0.6.0 | Same within-pair analysis; one member lost makes the pair incomplete (owner) |
| 2027-01-02 | Chi-square: goodness-of-fit effect from alternative proportions, w as advanced option; independence checked with SciPy ncx2, not GofChisquarePower; version 0.6.1 | w alone does not identify which categories change (owner) |
