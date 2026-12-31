# Power Lab

**Statistical power and sample-size planning** · An AXORIENT product.

Power Lab is a browser-based planning tool in development for researchers, monitoring, evaluation and learning (MEL) practitioners, programme designers and analysts. It is intended to make statistical planning more transparent by showing the method, assumptions, sample-size allocation, adjustments and interpretation behind a result.

> **Development status (31 December 2026):** in development. Selected reference checks have passed; the Welch and McNemar checks are still pending, and no statistician outside the build has reviewed the methods.

## Methods

| Method | Calculation |
|---|---|
| One group against a target value | One-sample t-test, noncentral t |
| Two separate groups, similar spread | Independent t-test, noncentral t |
| Two separate groups, different spread | Welch t-test, approximate noncentral t |
| Same people measured twice | Paired t-test, noncentral t |
| Three or more groups | One-way ANOVA, noncentral F |
| Two separate groups, proportions | Pooled-variance z-test, no continuity correction |
| Same people measured twice, proportions | Conditional exact McNemar test |

## Product principles

- **Statistical correctness:** state the method and its assumptions; make sidedness, degrees of freedom, allocation and rounding explicit.
- **Transparent assumptions:** show effect size, alpha, target power, allocation and design characteristics.
- **Responsible interpretation:** power is conditional on the assumed effect and model. It is not the probability that a study conclusion is correct.
- **Separate analysis and recruitment targets:** show analyzable sample separately from attrition inflation. Clustered designs remain outside the supported scope.
- **Reproducibility:** reports should identify method, assumptions, adjustments, rounding, sources and engine version. Reference code must not be described as validated before independent checks pass.

## Adjustments

Attrition inflation is available as a separate recruitment adjustment: `ceil(n / (1 - attrition))`.

**Clustered designs are not currently supported by the active power methods.** The generic design-effect multiplier has been removed from the calculator because it does not preserve method-specific group allocation or solve few-cluster inference, unequal cluster sizes or complex sampling. A dedicated cluster-design method requires its own statistical specification and validation.

## Application

The interface has four tabs: Start here, Calculator, Interpretation, and Report & code. The power curve is generated from the same method-specific engine function as the displayed calculation.

## Run locally

Use Node.js 22 or later for internal engine checks:

```bash
npm run test:engine
```

For a browser preview, serve the repository root with a static HTTP server and open `index.html`. External R and Python reference checks are separate from the internal engine tests.

## Validation status

Selected cross-checks passed on 30 December 2026. The R benchmark script ran with R 4.4.2 and `pwr 1.3-0`; the Python benchmark script ran with Python 3.12.16 and `statsmodels 0.14.6`. Eight additional numerical cases passed against the pinned Python reference with exact rounded sample-size agreement and power tolerance 1e-4. Seven generated R/Python cases executed and matched engine sample size, achieved power and recruitment targets. Browser smoke tests passed in Chromium at desktop and 390px mobile widths. See the [Stage 4 verification report](docs/stage4_verification_report.md), [one-sample t-test verification](docs/stage6_one_sample_validation.md), and [GitHub Actions verification run](https://github.com/databybrian/power-lab/actions/runs/52741082876). Welch-specific checks are being added separately.

These results establish agreement for the documented test cases, not every possible parameter combination or design. Do not mark the methods fully validated until broader boundary and assumption review and an independent statistical review are complete.

## Brand and assets

Power Lab is an AXORIENT product. Use the supplied SVG brand artwork rather than redrawing the logo. Local font assets include their SIL Open Font License notices in `lib/fonts/`.

## Licence and use

This repository is public temporarily for development review and preview. **No licence is granted to copy, modify, redistribute or commercially use its contents. All rights are reserved**, except rights that cannot be excluded by law. Public visibility does not itself grant reuse permission.

## Disclaimer

Power Lab is under development. Outputs depend on the selected method and assumptions. The tool is not a substitute for a study protocol, statistical analysis plan or review by a suitably qualified statistician.
