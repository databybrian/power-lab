# Power Lab — Statistical Validation Plan

**Status:** Stage 5 remediation and expanded validation in progress. Selected Stage 4 reference checks passed; no method has independent statistical sign-off.

## 1. Objective

Establish correctness and reproducibility across each method's explicitly supported domain. Validation includes mathematical routines, sample-size solvers, integer allocation, adjustment scope, power curves, generated code and reporting.

## 2. Validation layers

### A. Numerical primitives
- Normal CDF, survival function and quantile: centre, both tails and extreme representable probabilities.
- Central t and F CDFs and quantiles: low and high degrees of freedom.
- Noncentral t: df = 1 and 2, moderate and large noncentrality, positive and negative ncp, both tails.
- Noncentral F: low/high degrees of freedom and noncentrality; lower and upper tails.
- Incomplete beta: x near 0 and 1; balanced and highly imbalanced shape parameters.
- Root solver: exact endpoint roots, invalid brackets, non-finite function values, near-flat functions, convergence limits.

### B. Method parameter matrix
For every supported method, test:
- Effect sizes approaching zero and large but finite effects.
- Alpha values in the declared supported range.
- Target power strictly above alpha through high target power.
- Equal and unequal allocation where supported.
- Both alternatives where supported, including direction.
- Proportions near 0 and 1 and sparse expected counts.
- Minimum valid sample sizes and large sample sizes.
- Invalid, missing, non-finite and out-of-range values.

### C. Mathematical properties
- Power must be bounded in [0, 1].
- For a fixed design and effect, power should not decrease as sample size increases.
- For a fixed design and sample size, power should generally increase with effect magnitude under the same alternative.
- Increasing alpha should not reduce power.
- Increasing target power must not reduce the required sample size.
- Reported integer sample size must meet target power.
- The immediately smaller admissible sample allocation must fail the target, accounting for allocation-ratio rounding.

### D. Adjustment and interpretation
- Attrition: zero, moderate and high rates; invalid r = 1 and outside range.
- DEFF: ICC = 0, m = 1, boundary-near ICC, large m; unit compatibility.
- Explicitly test unsupported cluster use on paired sample units.
- Keep cluster recruitment inflation distinct from cluster-randomised-trial power and few-cluster inference.
- Confirm reports explain the adjustment assumptions and do not imply clustered inference has been solved.

### E. Reproducibility
- Compare against pinned independent references only when test definitions match.
- Record parameterisation, direction, continuity correction, degrees of freedom and rounding differences.
- Execute generated R and Python code, compare allocation, achieved power and recruitment totals.
- Verify the report, on-screen result and downloadable export describe the same calculation.

## 3. Reference software

Current pinned references:
- R 4.4.2 with `pwr 1.3-0`.
- Python 3.12.16 with `statsmodels 0.14.6`.
- SciPy may be used for distribution-function cross-checks; record its exact version and function.
- For unsupported designs, select a suitable independently maintained implementation or published benchmark. Do not force a package comparison where the statistical definitions differ.

## 4. Acceptance criteria

- Exact integer sample allocation agreement when parameterisations and rounding conventions are equivalent.
- Otherwise, document the difference and compare achieved power under a common allocation.
- Absolute power difference <= 1e-4 for established benchmark cases; tighter tolerances for elementary distribution functions where numerically justified.
- All reported sample sizes meet target power and minimality checks.
- Every exception has a documented rationale and reviewer approval.
- No method is promoted to validated solely because one package agrees with another.

## 5. Evidence record

For every test, retain:
- Method ID and engine commit.
- Test case ID and full inputs.
- Reference software, exact version and function.
- Power Lab output and reference output.
- Absolute and relative difference.
- Integer allocation and rounding comparison.
- Tolerance and rationale.
- Pass/fail and notes.
- Reviewer and review date.

## 6. Release decision

A method can be marked **Validated** only after its complete mandatory matrix passes or each exception is documented and approved, and an independent statistical review is recorded. Methods with unresolved discrepancies must remain unavailable or clearly experimental.
