# Power Lab

**Statistical power and sample-size planning** · An AXORIENT product.

Power Lab is a browser-based planning tool in development for researchers, monitoring, evaluation and learning (MEL) practitioners, program designers and analysts. It is intended to make statistical planning more transparent by showing the method, assumptions, sample-size allocation, adjustments and interpretation behind a result.

> **Development status (January 1, 2027): in development, validation ongoing.** Selected reference checks have passed for all seven methods. No statistician outside the build has reviewed them. Check assumptions and results before using them in a study.

## Methods

| Method | Calculation |
|---|---|
| One group against a target value | One-sample t-test, noncentral t |
| Two separate groups, equal variances | Independent t-test with pooled variance, noncentral t |
| Two separate groups, different spread | Welch t-test, two-sided, noncentral t approximation with Welch-Satterthwaite degrees of freedom |
| Same people measured twice | Paired t-test on within-pair differences, noncentral t |
| Three or more groups | Balanced one-way ANOVA omnibus F-test, noncentral F |
| Two separate groups, proportions | z-test: pooled variance under the null, separate variances under the alternative, no continuity correction |
| Same people measured twice, proportions | Conditional exact McNemar test on discordant pairs |

## References

| Method | Calculation reference | Foundational test reference | Software verification |
|---|---|---|---|
| One-sample t | Cohen (1988) | Student (1908) | R pwr 1.3-0; Python statsmodels |
| Independent t | Cohen (1988) | Student (1908) | R pwr 1.3-0; Python statsmodels |
| Paired t | Cohen (1988) | Student (1908) | R pwr 1.3-0; Python statsmodels |
| Welch | Satterthwaite (1946), degrees of freedom | Welch (1947) | R powerSurvEpi; independent Python verification (our own script) |
| One-way ANOVA | Cohen (1988) | Fisher (1925) | R pwr 1.3-0; Python statsmodels |
| Two independent proportions | SAS/STAT PROC POWER documentation, Pearson chi-square test | No separate foundational reference listed | R stats; Python statsmodels |
| McNemar | No published source has been identified for this exact conditional power and sample-size calculation. | McNemar (1947) | R exact calculation; independent Python verification |

An independent Python calculation written for this project is verification evidence, not an external methodological citation. Full citations and links are shown in the application and in each report. Details are in the [statistical methods register](docs/statistical_methods_register.md).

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

The interface has four tabs: Start here, Calculator, Interpretation, and Report & code. The power curve is generated from the same method-specific engine function as the displayed calculation. Each curve can be copied or downloaded as a 1600 x 900 image, or downloaded as a CSV file with its inputs, adjustments and validation status.

## Run locally

Use Node.js 22 or later for internal engine checks:

```bash
npm run test:engine
```

For a browser preview, serve the repository root with a static HTTP server and open `index.html`. External R and Python reference checks are separate from the internal engine tests.

## Validation status

The verification workflow compares all seven methods with pinned R and Python references and runs the generated R and Python code: R 4.4.2 (`pwr 1.3-0`, `powerSurvEpi 0.1.5`, `Exact 3.3`) and Python 3.12 (`statsmodels 0.14.6`, `SciPy 1.17.0`). The exact McNemar comparison covers two pinned cases. Browser smoke tests run in Chromium at desktop and mobile widths. See the [Stage 4 verification report](docs/stage4_verification_report.md) and [one-sample t-test verification](docs/stage6_one_sample_validation.md) for earlier records.

These results establish agreement for the documented test cases, not every possible parameter combination or design. Do not mark the methods fully validated until broader boundary and assumption review and an independent statistical review are complete.

## Brand and assets

Power Lab is an AXORIENT product. Use the supplied SVG brand artwork rather than redrawing the logo. Local font assets include their SIL Open Font License notices in `lib/fonts/`.

## Licence and use

This repository is public temporarily for development review and preview. See [LICENSE](LICENSE). **No licence is granted to copy, modify, redistribute or commercially use its contents. All rights are reserved**, except rights that cannot be excluded by law. Public visibility does not itself grant reuse permission.

## Disclaimer

Power Lab is under development. Outputs depend on the selected method and assumptions. The tool is not a substitute for a study protocol, statistical analysis plan or review by a suitably qualified statistician.
