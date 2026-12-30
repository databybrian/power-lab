# Power Lab --- Statistical Methods Register

**Status:** Initial framework; no method is approved for release until
its specification and validation evidence are completed.

This register is the source-of-truth index for the statistical methods
implemented in Power Lab. Add one detailed specification per design. Do
not infer that a method is supported merely because it appears in the
proposed roadmap.

## 1. Method inventory

  ---------------------------------------------------------------------------------------
  Method ID         Design          Status         Core method /  Key assumptions
                                                   distribution   
  ----------------- --------------- -------------- -------------- -----------------------
  PL-TT-IND-01      Two independent Proposed       Non-central t  Independent
                    means                          power          observations; specified
                                                   calculation    variance model; effect
                                                                  and allocation
                                                                  assumptions

  PL-TT-PAIRED-01   Paired means    Proposed       Non-central t  Correct pairing;
                                                   calculation on independent pairs;
                                                   within-pair    distributional
                                                   differences    assumptions for the
                                                                  paired differences

  PL-ANOVA-1W-01    One-way         Proposed       Non-central F  Independent
                    fixed-effects                  power          observations; common
                    ANOVA                          calculation    within-group variance;
                                                                  specified group
                                                                  structure

  PL-PROP-2-01      Two independent Proposed       Two-sample     Independent groups;
                    proportions                    proportion     specified proportions;
                                                   test power     test and
                                                   calculation    continuity-correction
                                                                  convention
  ---------------------------------------------------------------------------------------

## 2. Required specification template

Complete this for every method before coding:

### Method identity

-   Method ID:
-   Display name:
-   Supported version:
-   Status: Proposed / Specified / Implemented / Validated / Released.
-   Intended use:
-   Not suitable for:

### Statistical definition

-   Null hypothesis:
-   Alternative hypothesis:
-   Test statistic:
-   Sampling distribution under the alternative:
-   Effect-size definition and units:
-   Alpha definition:
-   Power definition:
-   Sidedness:
-   Allocation / group structure:
-   Variance and distribution assumptions:

### Numerical implementation

-   Formula or algorithm:
-   Distribution functions required:
-   Quantile / root-finding method:
-   Search bounds:
-   Convergence tolerance:
-   Integer rounding:
-   Failure / non-convergence handling:
-   Supported parameter domain:

### Provenance

-   Foundational method reference:
-   Secondary methodological reference:
-   Reference software and exact version:
-   Relevant official documentation:
-   What each source supports:
-   Known implementation differences:

### Validation

-   Reference examples:
-   Boundary cases:
-   Comparison results:
-   Numerical tolerance:
-   Regression test identifiers:
-   Reviewer / review date:

### Interpretation

-   Plain-language explanation:
-   Important assumptions:
-   Limitations:
-   Warning conditions:
-   Approved report wording:

## 3. Source attribution policy

Citations must be method-specific. A source should be cited only for the
method or claim it actually supports.

### Wilson score interval

Wilson, E. B. (1927). Probable inference, the law of succession, and
statistical inference. *Journal of the American Statistical
Association*, 22(158), 209--212.
https://doi.org/10.1080/01621459.1927.10502953

Use this citation only when implementing or discussing the Wilson score
interval for a binomial proportion. Wilson's score interval is not the
basis of the t-test, ANOVA or general power calculations.

The interval is obtained by inverting a score test. It can behave better
than the simple Wald interval in small samples and near 0 or 1, but it
is not a universal cure for sparse data or every interval-estimation
problem. State the interval method and its limits.

### Power and sample-size planning references to evaluate

-   Cohen, J. (1988). *Statistical Power Analysis for the Behavioral
    Sciences* (2nd ed.). Lawrence Erlbaum Associates. Foundational
    reference for conventional effect-size measures and power analysis;
    do not present Cohen's small/medium/large labels as universal
    substantive benchmarks.
-   Chow, S.-C., Shao, J., & Wang, H. (2008). *Sample Size Calculations
    in Clinical Research* (2nd ed.). Chapman & Hall/CRC. Broad reference
    for sample-size methods and design considerations.
-   Lakens, D. (2022). Sample size justification. *Collabra:
    Psychology*, 8(1), 33267. https://doi.org/10.1525/collabra.33267.
    Useful guidance on transparent sample-size justification and
    communicating assumptions.
-   Faul, F., Erdfelder, E., Lang, A.-G., & Buchner, A. (2007). G*Power
    3: A flexible statistical power analysis program for the social,
    behavioral, and biomedical sciences. *Behavior Research Methods*,
    39, 175--191. https://doi.org/10.3758/BF03193146. Reference for
    G*Power's power-analysis framework and software.
-   Faul, F., Erdfelder, E., Buchner, A., & Lang, A.-G. (2009).
    Statistical power analyses using G*Power 3.1: Tests for correlation
    and regression analyses. *Behavior Research Methods\*, 41,
    1149--1160. https://doi.org/10.3758/BRM.41.4.1149. Relevant to
    correlation and regression methods if added later; not a direct
    specification for every initial test.
-   R `pwr` package documentation and source for the exact
    function/version used in validation. Record the release/version and
    parameterisation in the validation log.
-   Statsmodels power-analysis documentation for the exact release used
    in validation. Record exact class/method and version.

Official software documentation is a cross-check and implementation
reference, not a substitute for a statistical method citation.

## 4. Method-specific cautions

### Independent-samples t-test

Specify whether the calculation assumes equal variances / pooled
standard deviation or uses a Welch-type approach. Do not mix effect-size
definitions or degrees-of-freedom methods. Allocation ratio must be
reflected in the calculation. Explain that the usual standardised mean
difference is conditional on the SD used.

### Paired t-test

The effect size must be based on the standard deviation of within-pair
differences, or the conversion from marginal SDs must explicitly use the
assumed within-pair correlation. Do not reuse the independent-groups
formula.

### One-way ANOVA

Specify the number of groups and the exact definition of Cohen's
f. State whether group sizes are equal. Explain that an omnibus
significant result does not identify which groups differ. Pairwise
comparisons and multiplicity require separate planning.

### Two independent proportions

Prefer direct input of the two anticipated proportions. Specify the test
(for example, score-based, pooled/unpooled normal approximation, exact
method), continuity-correction policy and sidedness. Low expected counts
and proportions near 0 or 1 require explicit caution. Do not silently
switch methods.

## 5. Threshold and warning register

Every warning must have: - unique warning ID; - triggering condition and
units; - classification (formal boundary, assumption, conventional
choice, heuristic); - methodological rationale and source; - severity; -
exact user-facing wording; - whether calculation is blocked, allowed
with warning or informational only.

Never create arbitrary thresholds simply to colour a dashboard.
Conventional 80% power and alpha 0.05 are choices, not universal
guarantees. The tool should explain trade-offs rather than label them as
inherently safe or unsafe.

## Locked V1 Convention: Two Independent Proportions (PL-PROP-2-01)
- **Status:** Specified (pending Stage 2 implementation and Stage 3 cross-check)
- **Primary method:** Cohen's h via arcsine-square-root transformation: h = 2*asin(sqrt(p1)) - 2*asin(sqrt(p2)) (preserve sign for one-sided tests; use |h| for two-sided symmetry per declared convention)
- **Continuity correction:** None in the primary approximation
- **Inputs:** Control proportion (p1), intervention proportion (p2) preferred over raw h, alpha, target power (1 - beta), sidedness, allocation ratio k = n2 / n1
- **Allocation & rounding:** Solve for (n1_exact, n2_exact) under k = n2 / n1; round conservatively up to integers (n1 = ceil(n1_exact), n2 = ceil(k * n1) or paired ratio reconciliation); verify achieved power >= target and check monotonicity at n1 - 1 where applicable
- **Primary reference:** R pwr::pwr.2p.test() / pwr::pwr.2p2n.test() (exact version recorded at validation)
- **Independent cross-check:** Python statsmodels NormalIndPower (exact release/method recorded at validation; methodological differences documented, not hidden)
- **Alternative method:** Unpooled normal approximation documented separately; NEVER silently substituted
- **Attribution guard:** Wilson (1927) applies only to Wilson score confidence intervals, never to power calculations

## Locked Adjustment Sequence & Rounding (Steps 1–4)
1. **Base analyzable sample (n0):** Individual-level analyzable sample from the selected test.
2. **Cluster design effect (optional, explicit):** DEFF = 1 + (m - 1) * ICC; n_c = n0 * DEFF (labelled strictly as a simplified equal-cluster approximation).
3. **Attrition adjustment:** n_r = ceil(n_c / (1 - r)) for r in [0, 1) (use n0 if no cluster adjustment).
4. **Operational cluster rounding:** When recruiting complete clusters, compute C = ceil(n_r / m) and report both C and implied participant target C * m alongside unadjusted/analyzable counts.
- **Few-cluster caveat:** DEFF does not correct degrees of freedom, small-sample inference, unequal cluster sizes, or ICC uncertainty; flag W-CLUSTER-01 and W-ATTRIT-01 and do not label as a validated CRT power calculation.

## 1. Method Inventory (Stage 2 Implemented — Stage 3 Pending)
| Method ID | Design | Status | Core method / distribution | Key assumptions & caveats |
| :--- | :--- | :--- | :--- | :--- |
| `PL-TT-IND-01` | Independent two-sample t-test | **Implemented (Unvalidated — Stage 3 pending)** | Non-central t (`df = n1 + n2 - 2`) | Equal variances assumed; no R/Python run recorded yet |
| `PL-TT-PAIRED-01` | Paired t-test | **Implemented (Unvalidated — Stage 3 pending)** | Non-central t (`df = n - 1`) | Normality of differences; audit integer rounding in solver |
| `PL-ANOVA-1W-01` | One-way ANOVA F-test | **Implemented (Unvalidated — Stage 3 pending)** | Non-central F | Balanced groups in V1; audit integer rounding in solver |
| `PL-PROP-2-01` | Two independent proportions | **Implemented (Unvalidated — Stage 3 pending)** | Cohen's h arcsine (no continuity correction) | Unpooled normal approx. kept separate; no silent fallback |

## Stage 3 Pre-Release Audit Items (Carry Forward)
- Verify `ttPairedSampleSize` and `anova1wSampleSize` root-solver bracketing under discrete `n` rounding.
- Verify extreme-tail `tQuantile` brackets and large-NCP mixture guards in `noncentralTCdf` / `noncentralFCdf`.

## Engine Status & Audit Notes (Stage 2–4)
- Methods `PL-TT-IND-01`, `PL-TT-PAIRED-01`, `PL-ANOVA-1W-01`, and `PL-PROP-2-01`: **Implemented — Unvalidated (Stage 3 pending)**.
- `PL-PROP-2-01`: Cohen's `h` primary path and separate unpooled normal approximation are both exposed; never silently substitute one for the other.
- Stage 3 audit items to verify before sign-off: rounding inside `ttPairedSampleSize` / `anova1wSampleSize` root-solver callbacks, and `tQuantile` / non-central CDF bracketing under extreme `alpha`, `df`, or `ncp`.