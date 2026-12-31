# Power Lab — Statistical Methods Register

**Current status:** Seven methods implemented; the one-sample t-test has passed selected pinned checks; broader review is ongoing. Selected R/Python reference checks and browser smoke tests have passed. Stage 5 numerical-boundary and assumption remediation is in progress. No method has independent statistical sign-off.

## 1. Current method inventory

| Method ID | Design | Current implementation | Main assumptions / limits |
|---|---|---|---|
| `PL-TT-ONE-01` | One-sample t-test | Noncentral t | Independent observations; fixed reference value; signed effect direction |
| `PL-TT-WELCH-01` | Welch independent-samples t-test | Welch-Satterthwaite df with noncentral-t approximation | Independent observations; separate group SDs; two-sided only in initial release |
| `PL-PROP-PAIRED-01` | Paired binary outcomes | Conditional exact McNemar test | Independent pairs; requires joint discordance probabilities p12 and p21 |
| `PL-TT-IND-01` | Independent two-sample t-test | Pooled-variance noncentral t | Independent observations, equal population variances, common SD, specified allocation |
| `PL-TT-PAIRED-01` | Paired t-test | Noncentral t on within-pair differences | Correct pairing; independent pairs; inference based on distribution of differences |
| `PL-ANOVA-1W-01` | One-way fixed-effects ANOVA | Noncentral F, balanced groups | Independent observations, common within-group variance, equal group sizes; omnibus test only |
| `PL-PROP-2-01` | Two independent proportions | Pooled-variance z-test (Fleiss, Tytun & Ury, 1980) | Independent groups; no continuity correction; approximation, not exact binomial inference |

Planned but not implemented: none of the three currently prioritised additions remains unimplemented; the methods still require their own validation and independent review.
- `PL-PROP-PAIRED-01`: McNemar paired binary-outcome test.
- A separate cluster-randomised-trial method, after its design and inference assumptions are specified.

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
- Excludes unequal variances, Welch inference, paired observations and cluster-randomised inference.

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
- Effect size: Cohen's f under the common within-group variance parameterisation.
- Balanced group sizes only.
- Omnibus power does not establish power for pairwise contrasts or multiplicity-adjusted comparisons.

### 2.6 PL-PROP-PAIRED-01 — Conditional exact McNemar test

- Test: conditional exact McNemar test for paired binary outcomes.
- Inputs: discordant joint probabilities p12 and p21, with p12 + p21 <= 1.
- Conditions on the number of discordant pairs; the conditional success probability under the alternative is p12 / (p12 + p21).
- Two-sided p-value uses the square / two-tail convention; one-sided alternatives greater and less are supported with direction checks.
- Sample-size unit: complete pairs. Power is discrete and the exact test may be conservative.
- Marginal pre/post proportions alone are insufficient; the discordance structure is required.

### 2.7 PL-PROP-2-01: Two independent proportions

- Method: two-sample z-test, pooled variance under the null, separate variances under the alternative, no continuity correction.
- Source: Fleiss, J. L., Tytun, A., & Ury, H. K. (1980). Biometrics, 36, 343-346; Fleiss, Levin & Paik (2003), Statistical Methods for Rates and Proportions, 3rd ed. Formula confirmed from secondary descriptions; the originals still need to be read.
- References: R `stats::power.prop.test(strict=TRUE)` (equal groups); statsmodels `power_proportions_2indep` (equal and unequal groups).
- Allocation ratio `k = n2 / n1`. One-sided tests run in the direction of the proportions entered.
- Warning when any expected event or non-event count is below 5.

## 3. Shared planning conventions

- Alpha is the Type I error probability and must be in (0, 1).
- Target power must be strictly greater than alpha and less than 1.
- Sample-size outputs are rounded conservatively to admissible whole analysis units, then achieved power is recalculated.
- For allocation ratios, report the actual integer group sizes and actual achieved power after allocation rounding.
- Attrition inflation is `ceil(n / (1-r))`, for `0 <= r < 1`.
- The generic DEFF `1 + (m - 1) * ICC` is only a simplified equal-cluster-size recruitment inflation. It is not a cluster-randomised-trial power method and does not handle few-cluster degrees of freedom, arm-specific cluster allocation, unequal cluster sizes or complex hierarchies.
- A cluster-adjusted recruitment target must not be described as a recalculated clustered-test power result.

## 4. Source attribution policy

Sources must be method-specific and cited only for claims they support.

- Cohen, J. (1988). *Statistical Power Analysis for the Behavioral Sciences* (2nd ed.). Lawrence Erlbaum Associates. Conventional effect-size definitions; contextual labels are not universal substantive thresholds.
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
3. Independent reference comparisons pass under equivalent parameterisations.
4. Generated code and report outputs are consistent.
5. Assumptions, warnings and exclusions are documented.
6. An independent statistical reviewer has reviewed the method and any discrepancies.
