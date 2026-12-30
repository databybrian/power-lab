# Power Lab — Planned Method Specifications (Stage 6)

**Status:** PL-TT-ONE-01 is implemented and selected pinned checks have passed; broader review remains pending. PL-TT-WELCH-01 is implemented with validation pending. PL-PROP-PAIRED-01 remains a specification proposed for review and is not implemented or approved for release. The method IDs are reserved pending final acceptance of the specification and reference strategy.

## 1. PL-TT-ONE-01 — One-sample t-test (implemented; selected checks passed)

### Intended use
Plan a one-sample t-test comparing a population mean with a fixed reference value, such as a baseline target or established benchmark.

### Statistical specification
- Null hypothesis: H0: mu = mu0.
- Test statistic: t = (sample mean - mu0) / (s / sqrt(n)).
- Degrees of freedom: df = n - 1.
- Sampling distribution under the alternative: noncentral t.
- Signed standardised effect: d = (mu - mu0) / sigma.
- Noncentrality: lambda = d * sqrt(n).
- Sample-size unit: independent observations.
- Supported alternatives: two-sided and one-sided. For one-sided greater, d must be positive; for one-sided less, d must be negative. The UI must make the direction explicit.
- Minimum valid sample: n >= 2.
- Target power must exceed alpha.

### Assumptions and exclusions
- Independent observations.
- Outcome distribution is approximately normal for small samples; with larger samples, the t procedure may be more robust depending on skewness and outliers.
- The reference value is fixed and specified before analysis.
- Does not handle paired observations (those use the paired method), repeated measures, clustering or a one-sample proportion.

### Reference strategy
- R: `pwr::pwr.t.test(type="one.sample")`, pinned to pwr 1.3-0.
- Python: `statsmodels.stats.power.TTestPower`, pinned to statsmodels 0.14.6.
- Cross-check sample size, rounded achieved power, one-sided direction and minimality. The one-sample and paired t methods share a distribution family but retain separate method IDs and interpretation.

## 2. PL-TT-WELCH-01 — Welch independent-samples t-test (implemented; validation pending)

### Intended use
Plan a two-independent-group comparison of means when equal population variances should not be assumed.

### Statistical specification
- Null hypothesis: H0: mu1 = mu2.
- Inputs: absolute mean difference Delta, SD1, SD2, alpha, target power and allocation ratio k = n2 / n1.
- Define v1 = SD1^2 / n1 and v2 = SD2^2 / n2.
- Welch-Satterthwaite degrees of freedom:
  df = (v1 + v2)^2 / (v1^2 / (n1 - 1) + v2^2 / (n2 - 1)).
- Noncentrality approximation:
  lambda = Delta / sqrt(v1 + v2).
- Approximate power is computed from a noncentral t distribution with the Welch-Satterthwaite df and noncentrality lambda.
- Integer allocation: n2 = ceil(k * n1); recalculate df and power after rounding.
- Initial release scope: two-sided only unless a separately validated directional formulation is added.

### Important approximation caveat
The Welch t statistic does not have an exact noncentral-t distribution under unequal variances. The noncentral-t / Welch-Satterthwaite approach is an approximation. PowerSurvEpi documents this parameterisation and supplies power and sample-size functions, but agreement with that package does not make the approximation exact. This method must be labelled accordingly and reviewed for variance ratios, allocation ratios and small samples.

### Assumptions and exclusions
- Independent observations within and between groups.
- Finite group variances; the anticipated SDs are specified separately.
- No paired observations, clustering, covariate adjustment, repeated measures or multiplicity adjustment.
- Do not request Cohen's d alone without defining the SD reference; use Delta, SD1 and SD2 to avoid ambiguity.

### Reference strategy
- R: `powerSurvEpi::powerWelchT` and `ssizeWelchT`, pin powerSurvEpi 0.1.5.
- Python: independently implement the documented Welch-Satterthwaite/noncentral-t approximation using SciPy distribution functions; record exact SciPy version. Add simulation checks under normal populations to assess approximation behaviour and Type I error, not as a substitute for analytical comparison.
- Compare across equal and unequal SDs, balanced and unbalanced allocation, small and large effects, and small/large sample sizes.
- Statsmodels `TTestIndPower` is not an appropriate direct reference because it implements the pooled-variance independent t-test, not Welch.

## 3. PL-PROP-PAIRED-01 — McNemar test for paired binary outcomes

### Intended use
Plan a paired binary comparison, such as a before/after binary outcome on the same participants or matched pairs.

### Statistical specification
Each pair has one of four outcomes. Let:
- p10 = probability of a discordant pair in which the first condition is 1 and the second is 0.
- p01 = probability of a discordant pair in which the first condition is 0 and the second is 1.
- pDisc = p10 + p01, the total discordance probability.
- Under H0, p10 = p01.
- The test uses discordant pairs; concordant pairs do not contribute to the McNemar statistic.
- Sample-size unit: complete pairs.
- Inputs must satisfy p10 >= 0, p01 >= 0 and p10 + p01 <= 1. Both cannot be zero for a positive-power superiority calculation.
- Direction must be explicit for one-sided tests.

### Proposed primary formulation
Use the **conditional exact McNemar test** as the initial primary method:
- Conditional on D discordant pairs, the number in one discordant direction follows Binomial(D, 0.5) under H0.
- Under the alternative, the conditional success probability is p10 / (p10 + p01), with D distributed according to Binomial(n, pDisc).
- Compute unconditional power by averaging the conditional exact rejection probability over D.
- Search integer n directly; do not use a continuous root approximation as if the power function were smooth.
- Record the exact two-sided p-value ordering convention used by the reference package. Exact methods can be conservative and power is discrete.

The asymptotic McNemar test (with and without continuity correction) may be offered later as a separately named formulation, never as a silent substitute for the exact method.

### Assumptions and exclusions
- Independent pairs.
- Pairing/matching is correctly specified.
- The joint discordant probabilities are known or estimated from defensible pilot evidence.
- Marginal pre/post proportions alone are insufficient to determine power; the discordance structure is essential.
- Does not handle clustered pairs, multiple matched controls, incomplete pairs, non-inferiority or equivalence without a separate specification.

### Reference strategy
- R: `Exact::power.paired.test(..., method="CM")`, pinned to Exact 3.3, for fixed-n conditional exact power; investigate `MESS::power_mcnemar_test(method="cond.exact")` pinned to MESS 0.6.0 for sample-size cross-check.
- Independent implementation: Python enumeration of the trinomial / conditional-binomial distribution, with explicit reproduction of the selected rejection-region convention.
- Cross-check fixed-n power at multiple discordance rates and n values before trusting any integer sample-size search.
- Review Berger & Sidik (2003), and the exact McNemar documentation by Fay, before finalising the method.

## 4. Cluster-design method — separate future specification

The generic DEFF control has been removed from the active calculators. A future cluster method must be specified independently and include:
- Cluster-randomised versus individually randomised clustered sampling distinction.
- Number of clusters per arm and allocation.
- Mean cluster size and variability in cluster size.
- ICC and sensitivity range.
- Degrees-of-freedom and small-sample correction.
- Outcome family and test statistic.
- Attrition at participant and cluster levels.
- Unequal cluster sizes and possible cluster loss.
- Independent reference package or published method.
- Operational recruitment rounding that preserves allocation by arm.

Do not assign a final method ID until the design and method have been selected.

## 5. Sources reviewed

- R `pwr` documentation: https://cran.r-project.org/web/packages/pwr/pwr.pdf
- Statsmodels `TTestPower`: https://www.statsmodels.org/stable/generated/statsmodels.stats.power.TTestPower.html
- PowerSurvEpi 0.1.5 documentation: https://cran.r-project.org/web/packages/powerSurvEpi/powerSurvEpi.pdf
- MESS 0.6.0 documentation: https://cran.r-project.org/web/packages/MESS/MESS.pdf
- Exact 3.3 documentation: https://cran.r-project.org/web/packages/Exact/Exact.pdf
- Fay, M. P. (2020). *Exact McNemar's Test and Matching Confidence Intervals*. https://cran.r-project.org/web/packages/exact2x2/vignettes/exactMcNemar.pdf
- Berger, R. L., & Sidik, K. (2003). Exact unconditional tests for 2 × 2 matched-pairs design. *Statistical Methods in Medical Research*, 12, 91–108. https://doi.org/10.1191/0962280203sm312ra
- Connor, R. J. (1987). Sample size for testing differences in proportions for the paired-sample design. *Biometrics*, 43(1), 207–211.

## 6. Approval gates before implementation

For each method:
1. Review and approve this specification.
2. Confirm the selected test, sidedness, effect parameterisation and exact/approximate convention.
3. Pin reference package versions and verify function availability in CI.
4. Build fixed-n reference comparisons before adding sample-size search.
5. Add boundary, discreteness, monotonicity and minimality tests.
6. Execute generated R/Python code and compare reports.
7. Obtain independent statistical review before release.
