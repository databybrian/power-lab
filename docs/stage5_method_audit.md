# Power Lab — Stage 5 Method and Assumption Audit

**Audit date:** 30 December 2026  
**Scope:** Seven currently implemented methods, shared numerical routines, adjustment logic, generated reference code and reporting.  
**Status:** Initial technical audit; remediation and independent statistical review remain open.  
**Release decision:** Do not describe the methods as fully validated or use this audit as independent statistical sign-off.

## 1. Executive findings

The selected Stage 4 reference and browser checks are useful evidence, but the source audit identifies additional domain and assumption issues that need to be resolved before release.

| ID | Area | Finding | Priority | Required action |
|---|---|---|---|---|
| AUD-01 | Noncentral t integration | The log-chi-square integration truncates at ±12 log-scale standard deviations. At df = 1, the lower omitted chi-square probability is approximately 1.65e-4, potentially exceeding the current 1e-4 comparison tolerance. | Critical | Replace fixed-width truncation with a tail-controlled integration interval and test df = 1, 2, low and high df against an independent reference. |
| AUD-02 | Normal CDF / quantile | The CDF uses a compact erf approximation and computes upper tails as 1 − CDF. Tail precision and quantile inversion are not established over the full accepted p domain. | High | Add high-precision tail tests; use a numerically stable normal survival function / inverse-tail implementation or restrict and document the supported domain. |
| AUD-03 | Power target domain | The shared probability guard accepts target power at or below alpha. Such requests are not meaningful positive-effect sample-size planning targets and can cause invalid root bracketing or misleading closed-form proportion results. | High | Require target power > alpha for sample-size solvers and test equality and below-alpha cases. |
| AUD-04 | Cluster adjustment scope | The same DEFF and operational rounding are applied to totals whose analysis units differ (participants, pairs, and balanced group totals). The formula alone does not implement cluster-randomised-trial inference, few-cluster degrees of freedom, or arm-specific cluster allocation. | Critical | Specify eligible use cases and units; restrict or redesign the UI/API so unsupported paired and CRT interpretations cannot be implied. Retain a clearly labelled approximation only where assumptions are met. |
| AUD-05 | One-sided direction | Positive d / dz represents the declared favourable direction for one-sided t-tests. The direction is implicit rather than stated in the method specification and report. The unpooled two-proportion helper currently uses an absolute difference for one-sided power. | High | Lock directional conventions; use signed differences for one-sided tests and reject inconsistent direction rather than silently taking an absolute value. |
| AUD-06 | Proportion approximation | Cohen's h normal approximation is not an exact binomial test. Boundary and sparse expected-count cases require stronger warnings and a clearly delimited supported interpretation. | High | Define a supported domain and warnings; test p values near 0/1, small differences, and unequal allocation against suitable references. |
| AUD-07 | Adjustment validation | The adjustment API accepts a positive fractional base sample and coerces the complete-cluster flag to Boolean. These inputs can conceal unit or type errors. | Medium | Require integer base analyzable units and a Boolean cluster-rounding flag; define what one unit represents for each method. |
| AUD-09 | Welch method | Welch-Satterthwaite degrees of freedom with a noncentral-t approximation are not an exact sampling distribution under unequal variances. | High | Keep two-sided only initially, label the approximation, validate variance-ratio and sample-size behaviour, and obtain independent review. |
| AUD-08 | Documentation status | The methods register, validation plan and interpretation rules contain stale “Proposed” / “Unvalidated (Stage 3 pending)” statements that conflict with the recorded selected Stage 4 checks. | Medium | Reconcile the documents while preserving the distinction between selected cross-checks and full validation. |

## 2. Method-by-method specification decisions to lock

### PL-TT-IND-01 — Independent two-sample t-test

- Test: pooled-variance, equal-variance independent-samples t-test.
- Distribution: noncentral t with df = n1 + n2 − 2.
- Effect size: d = (mean1 − mean2) / common within-group SD.
- Allocation: k = n2 / n1; integer allocation is reconciled and achieved power is recalculated after rounding.
- One-sided convention: positive d means the alternative is mean1 > mean2. The interface and report must state this direction.
- Not supported: unequal population variances / Welch inference, paired observations, clustered randomisation inference, or multiplicity-adjusted multi-arm comparisons.

### PL-TT-PAIRED-01 — Paired t-test

- Test: one-sample t-test on within-pair differences.
- Distribution: noncentral t with df = n_pairs − 1.
- Effect size: dz = mean(within-pair difference) / SD(within-pair differences).
- One-sided convention: positive dz means the mean paired difference under the declared subtraction order is greater than zero. The subtraction order must be explicit in the interface/report.
- The sample-size unit is a complete pair, not an individual participant.
- Cluster inflation must not label a pair count as a participant count. Any clustered-pair design needs its own specified unit and method.

### PL-ANOVA-1W-01 — One-way fixed-effects omnibus ANOVA

- Test: balanced, fixed-effects one-way omnibus F-test.
- Distribution: noncentral F with df1 = groups − 1, df2 = groups × (n_per_group − 1), lambda = N × f².
- Effect size: Cohen's f based on the standard deviation of group means relative to the common within-group SD.
- Equal group sizes only in the current implementation.
- Output is for the omnibus test; it does not power post-hoc contrasts or multiplicity-controlled comparisons.
- Clustered observations and unequal group sizes are not currently modelled.

### PL-PROP-2-01 — Two independent proportions

- Primary test approximation: two-sample normal approximation on the arcsine-square-root scale using Cohen's h; no continuity correction.
- Effect size: h = 2 asin(sqrt(p1)) − 2 asin(sqrt(p2)).
- Allocation: k = n2 / n1.
- Two-sided calculation uses |h|. One-sided calculation requires p1 > p2 under the current declared convention.
- This is not an exact binomial test, a score test with continuity correction, or the separate unpooled Wald approximation.
- Sparse and extreme proportions require caution; no claim of exact small-sample performance is permitted.

## 3. Cluster adjustment decision

The current expression DEFF = 1 + (m − 1)ICC is an equal-cluster-size approximation for variance inflation under a simple exchangeable within-cluster correlation structure. It does not by itself specify a complete cluster-randomised-trial sample-size calculation.

Before retaining the feature, the implementation must distinguish:
1. **Sampling-unit inflation:** the unit counted by n0 and m must be explicit and compatible.
2. **Operational recruitment:** whole-cluster rounding must preserve the study's allocation structure; for a two-arm cluster-randomised design, rounding the pooled total alone is insufficient.
3. **Inference:** few-cluster degrees of freedom and small-sample corrections are outside the DEFF multiplier.
4. **Cluster-size variation:** unequal cluster sizes require an explicit coefficient-of-variation assumption and an appropriate design-effect model.
5. **ICC uncertainty:** the planning ICC is an assumption and should be sensitivity-tested.

Proposed product boundary:
- Retain a clearly labelled simple DEFF calculator only for supported individual-level sample totals with equal cluster sizes and a stated ICC.
- Do not present it as a cluster-randomised-trial power calculator.
- Disable it for paired designs until the pair/cluster unit is specified.
- Develop a separate cluster-trial method only after the design, allocation, degrees-of-freedom correction and reference implementation are selected.

## 4. Numerical remediation and validation gates

### Numerical routines
- Tail-controlled noncentral-t integration, with explicit integration error / convergence checks.
- Stable normal CDF and survival-function calculations; quantile inversion tested in both tails.
- Noncentral-F mixture tests for small and large noncentrality, degrees of freedom and tail probabilities.
- Incomplete-beta tests near x = 0 and x = 1, and for imbalanced shape parameters.
- Root solver tests for endpoint roots, invalid brackets, non-finite function values, monotonicity and near-flat functions.

### Sample-size solvers
For every method and every supported alternative:
- Reject non-finite and out-of-domain inputs.
- Require target power > alpha.
- Test near-zero and large effects.
- Test low and high alpha and target power values.
- Test equal and unequal allocation where supported.
- Confirm achieved power at the reported integer allocation is at least the target.
- Confirm the immediately smaller admissible allocation fails the target.
- Check monotonicity as sample size increases.

### Independent reference policy
- Use R `pwr 1.3-0` and Python `statsmodels 0.14.6` only where their definitions match the Power Lab method.
- Record when a reference uses a different parameterisation or approximation.
- For methods not covered equivalently by those packages, identify another independently maintained implementation or published benchmark.
- An independent reviewer must review the specification and discrepancies; package agreement alone is not a substitute for review.

## 5. Planned implementation order

1. Resolve AUD-01 to AUD-05 and AUD-07 in the existing engine.
2. Add deterministic boundary and property-based numerical tests.
3. Restrict and relabel the cluster adjustment according to the agreed unit and design boundary.
4. Complete method-specific validation matrices for the seven existing methods.
5. Specify and implement one-sample t, Welch t and McNemar as separate method IDs.
6. Specify cluster-randomised-trial planning separately; do not extend the generic DEFF switch into a false CRT method.
7. Commission independent statistical review and record the reviewer's findings.

## 6. Current release wording

Use:

**Implemented — selected reference checks passed; broader numerical, boundary and assumption review in progress.**

Do not use “fully validated”, “validated for all designs”, or “cluster-trial calculator” until the relevant method-specific gates and independent review are complete.

## Dispositions (January 1, 2027)
| ID | Disposition |
|---|---|
| AUD-01 | Open. Noncentral t matched SciPy at 192 points in the December 31 review; df = 1 not retested separately. |
| AUD-02 | Open. Tail precision to be assessed in statistical review. |
| AUD-03 | Resolved. Target power at or below alpha is rejected. |
| AUD-04 | Resolved on the page, which offers no cluster adjustment. The unused code path stays until the sampling engine replaces it. |
| AUD-05 | Resolved. One-sided means the direction entered; Welch is two-sided only. |
| AUD-06 | Resolved. Pooled z-test replaces Cohen's h. Sparse counts remain a stated limitation. |
| AUD-07 | Open. Input checks on the adjustment code to be covered with the sampling engine. |
| AUD-08 | Resolved in this pass. |
| AUD-09 | Accepted limitation, stated on the page. |
