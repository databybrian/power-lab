# Power Lab — Stage 4 Verification Report

**Date:** 30 December 2026  
**Repository:** `databybrian/power-lab`  
**Verification run:** [GitHub Actions run #40 — Verification checks](https://github.com/databybrian/power-lab/actions/runs/52736720034)  
**Result:** All three CI jobs passed.

## 1. Summary

The four currently implemented methods passed the documented benchmark checks against pinned R and Python reference packages. Eight additional numerical cases passed against the pinned Python reference. Seven generated R/Python code cases executed successfully and matched the engine's sample size, achieved power, allocation and recruitment target. Chromium browser smoke tests passed at desktop and mobile widths.

This is evidence of agreement on the selected validation matrix. It is **not exhaustive statistical validation** and does not establish correctness for every possible parameter combination, design or assumption.

## 2. Software and environment

| Component | Version / environment |
|---|---|
| Operating system (R job) | Linux 7.0.0-1020-azure |
| R | 4.4.2 |
| R reference package | `pwr 1.3-0` |
| Operating system (Python job) | Linux 7.0.0-1020-azure, glibc 2.39 |
| Python | 3.12.16 |
| Python reference package | `statsmodels 0.14.6` |
| Browser automation | Playwright 1.52.0 |
| Browser | Chromium headless |
| Node engine checks | Node.js 22 |

The R workflow installed the CRAN source release and verified the package metadata before executing the reference script. The Python workflow installed the pinned version from `requirements-validation.txt`.

## 3. Pinned R and Python benchmark checks

All four baseline cases completed successfully.

| Method | R `pwr 1.3-0` result | Python `statsmodels 0.14.6` result |
|---|---|---|
| Independent t-test, d = 0.5 | Exact n = 63.76561; 64 per group; power 0.8014596 | Exact n = 63.76561059; 64 per group; power 0.80145956 |
| Paired t-test, dz = 0.5 | Exact n = 33.36713; 34 pairs; power 0.8077775 | Exact n = 33.36713118; 34 pairs; power 0.80777750 |
| One-way ANOVA, f = 0.25, 3 groups | Exact n = 52.3966 per group; 53 per group; 159 total; power 0.8048873 | Exact n = 157.18979242 total; 53 per group; 159 total; power 0.80488729 |
| Two proportions, p1 = 0.30, p2 = 0.50, k = 1.5 | h = 0.4115168; n1 = 78; n2 = 117; power 0.803793 | h = -0.41151685; n1 exact = 77.24673342; n1 = 78; n2 = 117; power 0.80379296 |

The ANOVA sample-size outputs use different but equivalent parameterisations: R reports the per-group sample size, while statsmodels reports total sample size. For the two-sided proportions case, R used the positive absolute value of Cohen's h, while statsmodels returned the signed effect size based on p1 − p2. The two-sided power calculation is symmetric to that sign.

The rounded sample sizes and achieved powers agree within the stated tolerance.

## 4. Wider numerical validation matrix

Eight additional cases passed against the pinned statsmodels reference. The checks required exact agreement on the rounded integer sample size and absolute achieved-power difference no greater than **1e-4**.

| Method | Additional case | Reference rounded result |
|---|---|---|
| Independent t-test | Small effect, d = 0.2 | 394 per group; power 0.80059313 |
| Independent t-test | Unequal allocation k = 1.5, d = 0.8, alpha = 0.01 | n1 = 41, n2 = 62; power 0.90870813 |
| Paired t-test | Small effect, dz = 0.3 | 90 pairs; power 0.80379430 |
| Paired t-test | dz = 0.8, alpha = 0.01 | 27 pairs; power 0.90505179 |
| One-way ANOVA | 2 groups, f = 0.15 | 176 per group; power 0.80137944 |
| One-way ANOVA | 5 groups, f = 0.4, alpha = 0.01 | 28 per group; power 0.91029709 |
| Two proportions | Low event rates, p1 = 0.05, p2 = 0.15 | 133 per group; power 0.80186682 |
| Two proportions | Unequal allocation k = 2, alpha = 0.01 | n1 = 132, n2 = 264; power 0.90052362 |

The matrix also checks that the sample size immediately below the reported minimum does not meet the target power.

## 5. Browser-level smoke tests

The Playwright/Chromium test passed on the current source tree using a local static HTTP server.

Checks covered:
- Initial calculation and switching among all four implemented methods.
- Invalid alpha and equal-proportion inputs, with recovery after correcting the values.
- Invalid cluster size, ICC and attrition values.
- Cluster-only, attrition-only and combined cluster-plus-attrition adjustments.
- Presence of the relevant cluster and attrition caveats.
- Report content, including base analyzable sample, achieved power and recruitment target.
- Generated R/Python code appears in the report view.
- Downloaded Markdown exactly matches the on-screen report.
- Desktop layout and a 390 × 844 mobile viewport.
- No uncaught browser runtime errors.

The mobile test initially found horizontal overflow (525px document width at a 390px viewport). The form controls and grid items were constrained; the final test reports a 390px document width at the 390px viewport.

**Scope limitation:** this was headless Chromium testing of the repository served locally in CI. It was not a production-domain deployment check, and Firefox/WebKit were not tested.

## 6. Generated code and report consistency

Seven generated-code cases were executed in both R and Python:
- Independent t-test, equal allocation, two-sided.
- Independent t-test, unequal allocation, one-sided.
- Paired t-test, two-sided.
- Paired t-test, one-sided.
- One-way ANOVA.
- Two independent proportions, two-sided.
- Two independent proportions, one-sided.

Each generated snippet checked its pinned package version and was executed in its respective runtime. The tests compared:
- Base analyzable sample size.
- Rounded sample allocation.
- Achieved power.
- Recruitment target after the same design-effect, attrition and whole-cluster adjustment sequence.

All seven cases passed. The browser test also confirmed that the exported Markdown report exactly matches the on-screen report and includes the base sample, achieved power and recruitment target.

## 7. Issues found and corrected during verification

1. **Playwright runner compatibility:** Playwright 1.52.0 could not install Chromium dependencies on the then-default Ubuntu 26.04 runner. The browser job was pinned to Ubuntu 24.04.
2. **R package version assertion:** R's `packageVersion()` representation did not preserve the literal `1.3-0` string. The check now reads the package DESCRIPTION version metadata.
3. **R namespace use:** the R benchmark script used unqualified package functions after only loading the namespace. Calls now use explicit `pwr::` qualification.
4. **Two-proportion reference search:** the R `pwr.2p2n.test` routine requires at least two observations in the first group. The integer search now starts at n1 = 2.
5. **Equal-proportion input:** equal proportions now produce an explicit domain error explaining that Cohen's h is zero.
6. **Student's t quantile bracketing:** a fixed normal-based bracket failed for low degrees of freedom. The quantile solver now expands its bracket to accommodate heavy tails.
7. **Mobile horizontal overflow:** input controls and grid items now shrink within the available viewport.

## 8. Remaining limitations and next work

- Only the four listed methods are implemented. One-sample t-test, Welch independent t-test and McNemar's test remain unimplemented.
- The numerical matrix is targeted, not exhaustive. More boundary cases, extreme effect sizes, alpha/power combinations and allocation ratios remain to be tested.
- The equal-cluster design-effect adjustment is a simplified approximation. It does not solve few-cluster degrees-of-freedom problems, unequal cluster sizes or complex sampling structures.
- Power calculations do not address bias, measurement error, confounding, non-representativeness or informative attrition.
- The unpooled normal approximation for two proportions remains a separate comparison and is not interchangeable with the primary Cohen's h formulation.
- Browser verification covered Chromium only and did not test the production deployment or clipboard permissions.
- A suitably qualified independent statistical reviewer should review the methods, parameter conventions, numerical routines and documented limitations before the product is described as fully validated.

## 9. Current status

**Selected cross-checks: passed. Full statistical validation: not yet established.**

The application should retain this distinction in its status notice. The successful CI run is linked above; future method changes should rerun the engine, reference, browser and code-generation checks.
