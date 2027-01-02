# Power Lab: Statistical Methods Register

**Current status:** Nine group-comparison and categorical methods implemented. Selected R and Python reference checks, generated-code checks and browser smoke tests have passed. Broader numerical-boundary and assumption review is ongoing. No method has independent statistical sign-off.

## 1. Current method inventory

| Method ID | Design | Current implementation | Main assumptions / limits |
|---|---|---|---|
| `PL-TT-ONE-01` | One-sample t-test | Noncentral t | Independent observations; fixed reference value; signed effect direction |
| `PL-TT-WELCH-01` | Welch independent-samples t-test | Welch-Satterthwaite df with noncentral-t approximation | Independent observations; separate group SDs; two-sided only in initial release |
| `PL-PROP-PAIRED-01` | Paired binary outcomes | Conditional exact McNemar test | Independent pairs; requires joint discordance probabilities p12 and p21 |
| `PL-TT-IND-01` | Independent two-sample t-test | Pooled-variance noncentral t | Independent observations, equal population variances, common SD, specified allocation |
| `PL-TT-PAIRED-01` | Paired t-test | Noncentral t on within-pair differences | Correct pairing; independent pairs; inference based on distribution of differences |
| `PL-ANOVA-1W-01` | One-way fixed-effects ANOVA | Noncentral F, balanced groups | Independent observations, common within-group variance, equal group sizes; omnibus test only |
| `PL-PROP-2-01` | Two independent proportions | Pooled-variance z-test | Independent groups; no continuity correction; approximation, not exact binomial inference |

Not implemented: a cluster-randomized-trial method, which needs its own design and inference assumptions first.

### 1.1 References by method

| Method | Calculation reference | Foundational test reference | Software verification |
|---|---|---|---|
| One-sample t | Cohen (1988) | Student (1908) | R pwr 1.3-0; Python statsmodels |
| Independent t | Cohen (1988) | Student (1908) | R pwr 1.3-0; Python statsmodels |
| Paired t | Cohen (1988) | Student (1908) | R pwr 1.3-0; Python statsmodels |
| Welch | Satterthwaite (1946), degrees of freedom | Welch (1947) | R powerSurvEpi 0.1.5; independent Python verification (our own script) |
| One-way ANOVA | Cohen (1988) | Fisher (1925) | R pwr 1.3-0; Python statsmodels |
| Two independent proportions | SAS/STAT PROC POWER documentation, Pearson chi-square test | No separate foundational reference listed | R stats; Python statsmodels |
| McNemar | No published source has been identified for this exact conditional power and sample-size calculation. | McNemar (1947) | R exact calculation (Exact 3.3); independent Python verification |

The independent Python calculations (`scripts/validate_statsmodels.py` for Welch, `scripts/validate_mcnemar.py`) were written for this project. They are verification evidence, not external methodological citations.

Full citations for the references above:

- Student (1908). The probable error of a mean. *Biometrika*, 6(1), 1–25. https://doi.org/10.1093/biomet/6.1.1
- Welch, B. L. (1947). The generalization of "Student's" problem when several different population variances are involved. *Biometrika*, 34(1–2), 28–35. https://doi.org/10.1093/biomet/34.1-2.28
- Satterthwaite, F. E. (1946). An approximate distribution of estimates of variance components. *Biometrics Bulletin*, 2(6), 110–114. https://doi.org/10.2307/3002019
- Fisher, R. A. (1925). *Statistical methods for research workers*. Oliver and Boyd. https://www.yorku.ca/pclassic/Fisher/Methods/index.htm
- Cohen, J. (1988). *Statistical power analysis for the behavioral sciences* (2nd ed.). Lawrence Erlbaum. https://doi.org/10.4324/9780203771587
- Fleiss, J. L., Levin, B., & Paik, M. C. (2003). *Statistical methods for rates and proportions* (3rd ed.). Wiley. https://doi.org/10.1002/0471445428
- McNemar, Q. (1947). Note on the sampling error of the difference between correlated proportions or percentages. *Psychometrika*, 12(2), 153–157. https://doi.org/10.1007/BF02295996

## 2. Method specifications

### 2.1 PL-TT-ONE-01 — One-sample t-test

- Null: population mean equals a fixed reference value.
- Distribution: noncentral t with df = n - 1 and ncp = d * sqrt(n).
- Effect size: signed d = (mean - reference) / population SD.
- Alternatives: two-sided, greater (d > 0) and less (d < 0).
- Sample-size unit: independent observations.
- Does not handle pairing, repeated measures or clustering.

### 2.2 PL-TT-WELCH-01 — Welch independent-samples t-test

- Test: two-sided Welch t-test for independent group means with unequal variances.
- Inputs: absolute mean difference, separate group SDs and allocation ratio.
- Welch-Satterthwaite degrees of freedom and noncentral-t power approximation.
- The noncentral-t representation is approximate, not an exact distribution for Welch's statistic under unequal variances. The interface displays W-WELCH-01 and the initial implementation is two-sided only.
- Initial release is two-sided only; independent observations; no clustering or covariate adjustment.

### 2.3 PL-TT-IND-01 — Independent two-sample t-test

- Null: equal population means.
- Alternative: one-sided or two-sided.
- Test statistic: pooled-variance independent-samples t statistic.
- Sampling distribution under the alternative: noncentral t.
- Degrees of freedom: `n1 + n2 - 2`.
- Effect size: `d = (mean1 - mean2) / common within-group SD`.
- Allocation ratio: `k = n2 / n1`.
- One-sided direction: positive d represents `mean1 > mean2`; this direction must be visible to users.
- Excludes unequal variances, Welch inference, paired observations and cluster-randomized inference.

### 2.4 PL-TT-PAIRED-01 — Paired t-test

- Null: mean within-pair difference equals zero.
- Test statistic: one-sample t statistic applied to within-pair differences.
- Sampling distribution under the alternative: noncentral t.
- Degrees of freedom: `n_pairs - 1`.
- Effect size: `dz = mean(within-pair difference) / SD(within-pair difference)`.
- Sample-size unit: complete pairs, not individual participants.
- One-sided direction: positive dz means the declared subtraction order yields a positive mean difference. The subtraction order must be stated.
- Cluster inflation is currently disabled for this method; clustered pairs require a separate specification.

### 2.5 PL-ANOVA-1W-01 — One-way fixed-effects omnibus ANOVA

- Null: all group means are equal.
- Alternative: at least one group mean differs.
- Test statistic: one-way ANOVA F statistic.
- Sampling distribution under the alternative: noncentral F.
- Degrees of freedom: `df1 = groups - 1`, `df2 = groups * (n_per_group - 1)`.
- Noncentrality: `lambda = N * f^2`, where `N = groups * n_per_group`.
- Effect size: Cohen's f under the common within-group variance parameterization.
- Balanced group sizes only.
- Omnibus power does not establish power for pairwise contrasts or multiplicity-adjusted comparisons.

### 2.6 PL-PROP-PAIRED-01: Conditional exact McNemar test

**References.** McNemar (1947) is the foundational reference for the test. It is not the source of the conditional power calculation below. No published source has been identified for this exact conditional power and sample-size calculation.

**Inputs.** Discordant joint probabilities p12 (first condition success, second failure) and p21 (the reverse), with p12 + p21 <= 1; number of pairs n; alpha; alternative. Marginal pre/post proportions alone are not enough.

**Derivation.**

1. The number of discordant pairs D follows Binomial(n, p12 + p21).
2. Given D, the number of pairs of the first discordant type, X, follows Binomial(D, q), where q = p12 / (p12 + p21).
3. The test conditions on D. Under the null hypothesis, X follows Binomial(D, 0.5).
4. Conditional power is the probability, under q, that X falls in the rejection region for that D.
5. Power = sum over D = 1 to n of P(D) × conditional power(D). D = 0 contributes nothing.

**Two-sided convention.** The p-value is twice the smaller tail ("square" or "two-tail"). With lower critical value c, the largest value with 2 × P(X <= c) <= alpha under the null, the test rejects when X <= c or X >= D - c. If no such c exists, conditional power is 0.

**One-sided alternatives.** "greater" (p12 > p21) rejects in the upper tail at alpha; "less" (p12 < p21) rejects in the lower tail at alpha. The direction of the inputs must match.

**Handling of discordant pairs.** Concordant pairs do not enter the test statistic. They matter only through n, which sets the distribution of D.

**Numerical treatment.** Terms with P(D) below 1e-17 are skipped. Power is not monotone in n because the test is discrete. The search returns the first n that reaches the target, starting at 2 pairs, or at about 95% of a normal approximation when that approximation exceeds 1,000 pairs (stepping down first if the start already reaches the target). It stops at 50,000 pairs. The test may be conservative.

**Numerical verification.** Two pinned cases, each at alpha 0.05 and target power 0.80, compared with `Exact::power.paired.test` (version 3.3, `method="CM"`, `tsmethod="square"`) and with an independent SciPy calculation (tolerance 1e-8 in the Python script):

| p12 | p21 | Alternative | Pairs | Achieved power | One pair fewer |
|---|---|---|---|---|---|
| 0.15 | 0.45 | two-sided | 56 | 0.805395 | 55 |
| 0.45 | 0.15 | greater | 44 | 0.800963 | 43 |

These two cases do not cover the whole input domain.

### 2.7 PL-PROP-2-01: Two independent proportions

- Method: two-sample z-test, pooled variance under the null, separate variances under the alternative, no continuity correction.
- Calculation reference: SAS/STAT PROC POWER documentation, Pearson chi-square test (formula matches: pooled variance under the null, separate under the alternative, both tails, no continuity correction). Fleiss, Levin & Paik (2003) has not been read and is not cited for the calculation.
- Additional source: Fleiss, J. L., Tytun, A., & Ury, H. K. (1980). A simple approximation for calculating sample sizes for comparing independent proportions. *Biometrics*, 36(2), 343–346.
- References: R `stats::power.prop.test(strict=TRUE)` (equal groups); statsmodels `power_proportions_2indep` (equal and unequal groups).
- Allocation ratio `k = n2 / n1`. One-sided tests run in the direction of the proportions entered.
- Warning when any expected event or non-event count is below 5.

### 2.8 PL-CHI-IND-01 and PL-CHI-GOF-01: Pearson chi-square tests

- Two separate methods: independence (rows x columns, from 2 x 2) and goodness of fit (2 or more categories).
- Large-sample noncentral chi-square: noncentrality N x w^2; df = (rows - 1)(columns - 1) or categories - 1.
- Cohen's w is entered directly. Goodness-of-fit expected proportions are fixed in advance, each between 0 and 1, summing to 1 within 0.001. They are recorded and do not change the sample size.
- Not covered: expected proportions or model parameters estimated from the data, exact tests, sparse-cell checks, clustering.
- Calculation reference: Cohen (1988). Foundational: Pearson (1900). Neither original has been read for this implementation.
- Software checks (generated code): R pwr::pwr.chisq.test; Python SciPy ncx2 for independence and statsmodels GofChisquarePower for goodness of fit.
- Pinned (assumed, alpha 0.05, power 0.80): w 0.3: 2 x 2 88, 2 x 3 108, 3 x 3 133, 3 categories 108; w 0.258, 3 categories 145.

## 3. Shared planning conventions

- Alpha is the Type I error probability and must be in (0, 1).
- Target power must be strictly greater than alpha and less than 1.
- Sample-size outputs are rounded conservatively to admissible whole analysis units, then achieved power is recalculated.
- For allocation ratios, report the actual integer group sizes and actual achieved power after allocation rounding.
- Attrition inflation is `ceil(n / (1-r))`, for `0 <= r < 1`.
- The generic DEFF `1 + (m - 1) * ICC` is only a simplified equal-cluster-size recruitment inflation. It is not a cluster-randomized-trial power method and does not handle few-cluster degrees of freedom, arm-specific cluster allocation, unequal cluster sizes or complex hierarchies.
- A cluster-adjusted recruitment target must not be described as a recalculated clustered-test power result.

## 4. Source attribution policy and additional sources

Sources must be method-specific and cited only for claims they support. The list below holds background sources beyond the references in section 1.1.

- Cohen (1988), section 1.1: conventional effect-size labels are not universal substantive thresholds.
- Chow, S.-C., Shao, J., & Wang, H. (2008). *Sample Size Calculations in Clinical Research* (2nd ed.). Chapman & Hall/CRC.
- Lakens, D. (2022). Sample size justification. *Collabra: Psychology*, 8(1), 33267. https://doi.org/10.1525/collabra.33267
- Faul, F., Erdfelder, E., Lang, A.-G., & Buchner, A. (2007). G*Power 3. *Behavior Research Methods*, 39, 175–191. https://doi.org/10.3758/BF03193146
- R `pwr` documentation and source code, with exact version and function recorded.
- Statsmodels documentation for the exact release and class/method recorded.
- Wilson, E. B. (1927). Probable inference, the law of succession, and statistical inference. *Journal of the American Statistical Association*, 22(158), 209–212. https://doi.org/10.1080/01621459.1927.10502953. This reference applies only to Wilson score confidence intervals, not to power calculations.

## 5. Method approval gate

A method is not “Validated” until:
1. Its specification and supported domain are approved.
2. Numerical boundary, monotonicity, rounding and invalid-input tests pass.
3. Independent reference comparisons pass under equivalent parameterizations.
4. Generated code and report outputs are consistent.
5. Assumptions, warnings and exclusions are documented.
6. An independent statistical reviewer has reviewed the method and any discrepancies.

## Planned methods (not implemented)
See expansion_architecture.md. Nothing listed there is available or validated.

## Batch 02: single-group planning (expansion branch, January 1, 2027)
src/engine/methods/single.js. Selected checks passed (pinned values matched SciPy; generated Python run). Generated R not yet run. Not reviewed by a statistician.
| Calculation | Formula | Source | Pinned value (95%) |
|---|---|---|---|
| Estimate an average | smallest n with t × SD / √n ≤ margin | Penn State STAT 800, 4.6.4 | SD 2, margin 0.5: 64 |
| Estimate a percentage | ceil(z² p(1−p) / margin²) | Penn State STAT 500, lesson 5 | p 0.5, margin 0.05: 385 |
| Proportion against a target | two-sided normal approximation | NIST e-Handbook 7.2.4.2 | 0.5 vs 0.6, 80% power: 194 |

January 1, 2027: curves and Start here profiles added for these three. Generated R and Python are compared with the calculator by tests/single_codegen.mjs.

## Batch 03: sampling design for One group calculations (January 1, 2027)
src/engine/sampling/design.js. Order: n, design effect, finite population correction, allocation, non-response, whole clusters. Not reviewed by a statistician.
| Step | Formula | Source | Pinned value |
|---|---|---|---|
| Design effect | 1 + ((CV^2 + 1)m - 1) x ICC | Eldridge, Ashby and Kerry 2006 (original still to be read) | n 385, ICC 0.05, m 20, 10% non-response: analyze 751, approach 835, 42 clusters |
| Finite population (estimates only) | n / (1 + (n - 1)/N) | Penn State STAT 415, 6.3 | same with N 2000: 547, 608, 31 |
| Proportional allocation | n x Nh / N | Penn State STAT 506, lesson 6 | 400 over 4000/3000/2000/1000: 160, 120, 80, 40 |
| Neyman allocation | n x Nh Sh / sum(Nk Sk) | Penn State STAT 506, lesson 6 (optimal, equal cost) | SD .5/.4/.45/.3: 182, 110, 82, 28 |

Conventions: m is people sampled per cluster; each stratum is rounded up; no minimum number of clusters is set (needs a source). Group comparisons have no design effect.

## Batch 04: repeated cross-sectional design (January 2, 2027)
src/engine/methods/rounds.js. Two independent rounds. Percentages: existing two-proportion z-test. Averages: existing independent t-test. Not reviewed by a statistician.
- Each round: n, design effect 1 + ((CV^2 + 1)m - 1) x ICC, non-response, whole clusters. A fixed sample is worth floor(n / design effect).
- No credit for returning to the same clusters (owner decision). With a non-negative cluster autocorrelation this errs toward a larger sample.
- Pinned (assumed inputs): 40% to 50%, power 0.80: 388 per round; ICC 0.05, m 30, 10% non-response: 951, 1,057, 36 clusters. Fixed 1,070 and 1,420: power 0.999 without design effect, 0.888 with 2.45; smallest rise from 40% to 45.6% and 48.8%.
- Not covered: strata, finite population correction, unequal planned rounds.

## Batch 04b: two-stage sampling for two rounds (January 2, 2027)
- Design effect 1 + (m - 1) x ICC1 + m x (k - 1) x ICC2, ICC2 <= ICC1. Heo and Leon 2008; Teerenstra et al. 2010 (originals still to be read; formula checked against a restatement, PMC9054939). Developed for cluster trials; use for two survey rounds is an adaptation.
- Planning: m and k entered; analyze, recruit, whole schools. Achieved: schools, classes and students entered per round; m and k are averages; approximate. Unequal sizes are not modeled.
- Pinned (assumed): m 30, k 2, ICC 0.05 and 0.03: design effect 3.35; 40% to 50%: 1,300 analyze, 1,445 recruit, 25 schools, 50 classes, 1,500 students.
- Sensitivity grids: ICC1 by ICC2, and m by k (planning only). Defaults are half, same and double for ICCs; illustrative, editable.
- One group mode still covers one stage only.
