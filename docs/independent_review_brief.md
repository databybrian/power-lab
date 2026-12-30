# Power Lab — Independent Statistical Review Brief

**Purpose:** Obtain an independent statistical review before any method is described as fully validated or released for study-planning decisions.

## 1. Product and current scope

Power Lab is a browser-based statistical power and sample-size calculator. The active engine currently contains seven method IDs:

| Method ID | Method | Review status |
|---|---|---|
| PL-TT-ONE-01 | One-sample t-test | Selected pinned reference checks passed; broader review ongoing |
| PL-TT-WELCH-01 | Welch independent-samples t-test | Newly implemented; validation pending |
| PL-PROP-PAIRED-01 | Conditional exact McNemar test | Newly implemented; validation pending |
| PL-TT-IND-01 | Independent two-sample pooled-variance t-test | Selected pinned reference checks passed; broader review ongoing |
| PL-TT-PAIRED-01 | Paired t-test | Selected pinned reference checks passed; broader review ongoing |
| PL-ANOVA-1W-01 | Balanced one-way fixed-effects omnibus ANOVA | Selected pinned reference checks passed; broader review ongoing |
| PL-PROP-2-01 | Two independent proportions using Cohen's h normal approximation | Selected pinned reference checks passed; broader review ongoing |

Not implemented: Welch independent-samples t-test, McNemar paired binary-outcome test, and cluster-randomised-trial power planning. Their proposed specifications are in `docs/planned_method_specifications.md`.

The generic design-effect control has been removed from the active calculators. Clustered designs are not currently supported.

## 2. Review questions

For each implemented method, please assess:

1. Is the null/alternative hypothesis and test statistic correctly specified?
2. Are the sampling distribution, degrees of freedom and noncentrality parameter correct?
3. Is the effect-size definition and direction clear and consistent?
4. Are the power-tail calculations correct for one- and two-sided alternatives?
5. Is the sample-size root search valid over the claimed domain?
6. Does integer rounding preserve allocation and achieve the target power?
7. Are the numerical distribution routines sufficiently accurate and stable?
8. Are the assumptions and exclusions communicated accurately?
9. Are the report and generated R/Python snippets statistically equivalent to the displayed calculation?
10. What additional tests or restrictions are needed before release?

## 3. Shared numerical routines to review

- Normal CDF, survival function and quantile in `src/math/special.js`.
- Central t CDF and quantile.
- Noncentral t CDF using log-chi-square integration.
- Noncentral F CDF and survival using a Poisson-weighted incomplete-beta mixture.
- Regularized incomplete beta and log-gamma functions.
- Bisection root solver and integer sample-size verification.

Please pay particular attention to tail accuracy, integration truncation, convergence behaviour, and error propagation.

## 4. Adjustment and interpretation boundary

- Attrition inflation is a separate recruitment adjustment.
- Clustered designs are excluded from the active methods. The generic DEFF utility is not presented as a cluster-trial power method.
- The proportion method is an arcsine/Cohen's h normal approximation without continuity correction; it is not an exact binomial method.
- The one-way ANOVA calculation is balanced and omnibus only.
- The independent t-test is pooled-variance, not Welch.
- The paired t-test counts complete pairs.

## 5. Evidence supplied

The repository contains:
- `docs/statistical_methods_register.md`
- `docs/validation_plan.md`
- `docs/interpretation_and_warnings.md`
- `docs/stage5_method_audit.md`
- `docs/stage4_verification_report.md`
- `docs/planned_method_specifications.md`
- Pinned R/Python validation scripts under `scripts/`
- Engine, boundary, wider matrix, code-generation and browser tests under `tests/`

The Stage 4 verification report documents selected comparisons against R `pwr 1.3-0` and Python `statsmodels 0.14.6`. These are selected cross-checks, not a claim of exhaustive validation. The one-sample method was added after that report and requires its own validation evidence.

## 6. Requested reviewer output

Please provide:
- Reviewer name, qualifications and date.
- Method-by-method findings (pass / pass with conditions / fail).
- Formula or implementation discrepancies with reproducible examples.
- Required domain restrictions and warnings.
- Additional benchmark cases and tolerances.
- Whether generated reference code is statistically equivalent.
- Release recommendation and any conditions.

A method must not be marked fully validated until findings are resolved and the review is recorded. Package agreement alone is not independent statistical sign-off.
