# Power Lab — Stage 6 One-Sample t-Test Verification

**Date:** 30 December 2026  
**Method ID:** `PL-TT-ONE-01`  
**Verification run:** [GitHub Actions run #114 — Verification checks](https://github.com/databybrian/power-lab/actions/runs/52741082876)  
**Result:** Engine, browser and pinned reference jobs passed.

## 1. Method specification

- Test: one-sample t-test against a fixed reference mean.
- Signed effect: `d = (population mean - reference mean) / population SD`.
- Degrees of freedom: `n - 1`.
- Noncentrality: `d * sqrt(n)`.
- Alternatives: two-sided, greater (d > 0) and less (d < 0).
- Sample-size unit: independent observations.
- The method requires target power > alpha and rejects a zero effect or a direction/effect-sign mismatch.

## 2. Pinned reference results

Environment:
- R 4.4.2; `pwr 1.3-0`.
- Python 3.12.16; `statsmodels 0.14.6`.

| Case | R exact n | Python exact n | Rounded n | R achieved power | Python achieved power |
|---|---:|---:|---:|---:|---:|
| Two-sided, d = 0.5, alpha = 0.05, power = 0.80 | 33.36713 | 33.3671311843 | 34 | 0.8077775 | 0.8077775013 |
| One-sided less, d = -0.5, alpha = 0.05, power = 0.80 | 26.13753 | 26.1375038171 | 27 | 0.8118316 | 0.8118315517 |

A further small-effect case (two-sided d = 0.2, alpha = 0.05, target power = 0.80) returned n = 199 and achieved power 0.8016910 against the pinned statsmodels reference.

The engine's continuous root for the two-sided d = 0.5 case was 33.36712848, differing from statsmodels by approximately 2.7e-6. The integer sample size and achieved power agree; the root tolerance is recorded in the method test.

## 3. Additional checks

- Correct greater and less direction handling with signed d.
- Direction/effect-sign mismatch is rejected.
- Zero effect is rejected.
- Target power at or below alpha is rejected.
- Integer minimality: n = 34 meets the two-sided target while n = 33 does not; n = 27 meets the one-sided target while n = 26 does not.
- Generated R and Python snippets executed in CI and matched engine sample size, achieved power and recruitment target.
- Browser smoke test covered method selection, signed negative effect entry, lower-tail selection, two-sided recovery, report and code display, Markdown export equality and mobile layout.
- Full nine-case generated-code consistency test passed.

## 4. Release status

**Implemented — selected reference checks passed; broader numerical, boundary and assumption review remains in progress.**

This is not independent statistical sign-off or exhaustive validation. The one-sample method should remain subject to the same review gate as the original methods.
