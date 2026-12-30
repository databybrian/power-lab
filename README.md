# Power Lab

**Statistical power and sample-size planning**  
**An AXORIENT product**

Power Lab is being developed as a browser-based tool to help researchers, monitoring, evaluation and learning (MEL) practitioners, programme designers and analysts explore how study assumptions affect statistical power and sample-size requirements.

The aim is to make statistical planning more transparent: show the method and assumptions behind a result, explain what the result means, and distinguish the sample required for analysis from the number of participants that may need to be recruited.

> **Development status:** Power Lab is currently a development scaffold. The calculation methods, application interface and validation workflow are not yet complete. It is not ready for research or operational use.

## Current repository state

The repository contains the initial project structure, brand assets, local font assets, early JavaScript and styling foundations, and working documentation for the methods, interpretation, validation and project decisions.

The following remain to be completed:

- Finalise and document the statistical specification for each supported method.
- Implement and test the calculation engine.
- Independently validate calculations against appropriately matched reference implementations.
- Build the browser interface and power-curve visualisation.
- Implement interpretation, warnings, reporting and reproducible code output.
- Complete browser, accessibility and deployment checks.

A file or method appearing in the project plan does not mean it has been implemented or validated.

## Planned statistical scope

The initial method set under specification includes:

- One-sample t-test.
- Independent-samples t-test assuming equal variances.
- Welch independent-samples t-test.
- Paired-samples t-test.
- One-way fixed-effects ANOVA.
- Two independent proportions, using Cohen's *h* (the arcsine-square-root effect-size transformation) as the planned primary formulation.
- Paired binary outcomes using McNemar's test, subject to a complete specification and validation.

These are planned methods, not a claim of current functionality. Each method must have its own documented assumptions, parameterisation, numerical implementation, test cases and validation evidence before it can be presented as ready.

The unpooled normal approximation for two independent proportions is distinct from the Cohen's *h* formulation. Results from the two approaches must not be presented as interchangeable.

## Product principles

### Statistical correctness
Calculations must follow a clearly stated statistical method. Method-specific conventions—including sidedness, degrees of freedom, allocation ratio, continuity correction and rounding—must be explicit.

### Transparent assumptions
Users should be able to see the assumptions that drive a result, including effect size, significance level, target power, allocation and design characteristics.

### Responsible interpretation
Power is conditional on the assumed effect and statistical model. It is not the probability that a study conclusion is correct, and a calculated sample size does not remove bias, poor measurement, confounding or problems with representativeness.

### Separate analysis and recruitment targets
Where adjustments are used, Power Lab should distinguish the analyzable sample from the recruitment target. Attrition and clustering adjustments must be explained and must not silently change the underlying test calculation.

### Reproducibility
Reports should identify the method, assumptions, adjustments, rounding, sources and engine version. R and Python code should only be labelled as validated or equivalent after the corresponding checks have been completed.

## Planned design adjustments

The project is considering transparent planning adjustments, including:

- **Attrition:** inflate the analyzable sample to account for an assumed proportion of loss to follow-up.
- **Clustering:** use a clearly labelled design-effect approximation for eligible equal-cluster designs, with the assumptions and limitations shown.

A simple design effect does not, by itself, account for the degrees-of-freedom and inference issues associated with a small number of clusters or more complex cluster-randomised designs. Such limitations must be visible wherever the approximation is offered.

## Planned application experience

The intended application is organised around three connected areas:

1. **Calculator** — choose a method, enter assumptions and inspect the resulting sample-size or power calculation.
2. **Interpretation** — explain the result, assumptions, warnings and limitations in plain language.
3. **Report & code** — present a reproducible summary, method references and code where implementation parity has been established.

A power curve must be generated from the same calculation method as the displayed result. It must not be a decorative or independently fitted approximation.

## Technical direction

- Static browser application; no account or backend is planned.
- Keep statistical calculations separate from interface and presentation code.
- Prefer a small dependency footprint and locally served assets.
- Use explicit input validation and fail clearly for invalid domains or numerical non-convergence.
- Establish automated unit, boundary, regression and independent-reference tests before release.
- Keep the application usable on desktop and mobile.

## Brand and attribution

Power Lab is an AXORIENT product.

The product uses the AXORIENT brand system and approved brand assets. Logo artwork should be used from the supplied SVG files rather than redrawn. Fonts and other bundled assets should retain their applicable licence notices.

## Development documentation

The `docs/` directory contains the project instructions, statistical methods register, interpretation and warnings guidance, validation plan and decisions log. These documents guide development; they are not evidence that the corresponding functionality or validation work is complete.

## Running the project

The application entry point and complete run/deployment workflow are still being developed. The repository should not yet be treated as a released, working calculator.

## Licence and use

This repository is public temporarily to support development review and GitHub Pages preview. **It is not open-source software and no licence is granted to copy, modify, redistribute or commercially use its contents. All rights are reserved by the copyright holder**, except for rights that cannot be excluded by law. Public repository visibility does not itself grant reuse permission.

## Disclaimer

Power Lab is a statistical planning tool under development. Even when released, its outputs will depend on the assumptions and methods selected by the user. It is not a substitute for a study protocol, a statistical analysis plan or review by a suitably qualified statistician.
