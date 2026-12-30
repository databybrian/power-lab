# Power Lab

**Statistical power and sample-size planning** · An AXORIENT product.

Power Lab is a browser-based planning tool in development for researchers, monitoring, evaluation and learning (MEL) practitioners, programme designers and analysts. It is intended to make statistical planning more transparent by showing the method, assumptions, sample-size allocation, adjustments and interpretation behind a result.

> **Development status:** The repository now contains an application shell and four calculation methods, but the application and statistical methods remain under review. Results are not validated and must not be used for study decisions.

## Current implemented method IDs

- `PL-TT-IND-01`: independent two-sample t-test assuming equal variances.
- `PL-TT-PAIRED-01`: paired t-test.
- `PL-ANOVA-1W-01`: one-way fixed-effects omnibus ANOVA F-test.
- `PL-PROP-2-01`: two independent proportions using the Cohen's h arcsine-square-root approximation as the primary formulation.

The separate unpooled normal approximation for two proportions is not interchangeable with the Cohen's h method. Welch's t-test, one-sample t-test, McNemar's test and other planned methods are not currently exposed in the application.

## Product principles

- **Statistical correctness:** state the method and its assumptions; make sidedness, degrees of freedom, allocation and rounding explicit.
- **Transparent assumptions:** show effect size, alpha, target power, allocation and design characteristics.
- **Responsible interpretation:** power is conditional on the assumed effect and model. It is not the probability that a study conclusion is correct.
- **Separate analysis and recruitment targets:** show analyzable sample separately from attrition and clustering adjustments.
- **Reproducibility:** reports should identify method, assumptions, adjustments, rounding, sources and engine version. Reference code must not be described as validated before independent checks pass.

## Adjustments

The adjustment engine applies the agreed sequence:

1. Start with the base analyzable sample.
2. Apply the equal-cluster design effect approximation, DEFF = 1 + (m − 1) × ICC.
3. Inflate for attrition: ceil(cluster-adjusted n / (1 − attrition)).
4. Where complete clusters are required, round up to a whole number of clusters.

A design-effect adjustment alone does not handle small-cluster degrees-of-freedom issues, unequal cluster sizes or complex cluster designs. Those limitations must be considered before using the approximation.

## Application

The intended interface has three connected areas: Calculator, Interpretation, and Report & code. The power curve is generated from the same method-specific engine function as the displayed calculation.

## Run locally

Use Node.js 22 or later for internal engine checks:

```bash
npm run test:engine
```

For a browser preview, serve the repository root with a static HTTP server and open `index.html`. External R and Python reference checks are separate from the internal engine tests.

## Validation status

The R and Python scripts are reference checks, not proof of validation. Record the operating system, runtime and package versions, inputs, reference outputs, Power Lab outputs, tolerances and reviewer before marking a method validated. The R script expects `pwr 1.3-0`; the Python script expects `statsmodels 0.14.6`.

## Brand and assets

Power Lab is an AXORIENT product. Use the supplied SVG brand artwork rather than redrawing the logo. Local font assets include their SIL Open Font License notices in `lib/fonts/`.

## Licence and use

This repository is public temporarily for development review and preview. **No licence is granted to copy, modify, redistribute or commercially use its contents. All rights are reserved**, except rights that cannot be excluded by law. Public visibility does not itself grant reuse permission.

## Disclaimer

Power Lab is under development. Outputs depend on the selected method and assumptions. The tool is not a substitute for a study protocol, statistical analysis plan or review by a suitably qualified statistician.
