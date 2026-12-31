# Power Lab: Interpretation and Warning Rules

## Status wording

Use **Implemented: selected checks passed**, and state that broader boundary and assumption review and independent statistical review remain outstanding.

Do not claim full validation or independent statistical sign-off. Reports and exports must carry the same status.

## Method-specific interpretation

- Independent t-test: pooled-variance method; assumes independent observations and equal population variances. Positive d is Group 1 mean greater than Group 2 mean for one-sided tests.
- Paired t-test: effect size is based on within-pair differences. State the subtraction order. Sample size is in complete pairs, not individual participants.
- One-way ANOVA: balanced fixed-effects omnibus test. It does not power pairwise comparisons or multiplicity-adjusted post-hoc tests.
- Two proportions: z-test with pooled variance under the null, separate variances under the alternative and no continuity correction. It is not an exact test. A one-sided test runs in the direction of the two proportions entered.
- McNemar: conditional exact test on discordant pairs; two-sided p-value is twice the smaller tail. McNemar (1947) is the foundational reference for the test, not the source of the power calculation.

## Warnings

### W-MCNEMAR-01: Exact McNemar test
The conditional exact McNemar test uses only discordant pairs. Its power is discrete and may be conservative. The joint discordance probabilities p12 and p21 must be justified; marginal pre/post proportions alone are insufficient.

### W-WELCH-01: Welch power approximation
Welch power uses a noncentral-t approximation with Welch-Satterthwaite degrees of freedom. The Welch statistic does not have an exact noncentral-t distribution under unequal variances. Review approximation behavior for small samples and strongly unequal variances; the initial implementation is two-sided only.

### W-CLUSTER-01: Simplified cluster recruitment inflation
Use only as approximate recruitment inflation under equal cluster sizes and a stated ICC. It does not adjust the base test's degrees of freedom, model few clusters, account for unequal cluster sizes, preserve arm-specific cluster allocation or constitute a cluster-randomised-trial power calculation. Paired designs are excluded until the analysis unit is specified.

### W-ATTRIT-01: Attrition inflation
Inflating recruitment for expected attrition does not remove attrition bias, informative missingness or differential loss between groups.

### W-PROP-01: Proportion approximation
Low event rates, extreme anticipated proportions and sparse expected counts can affect the normal approximation. Inspect expected cell counts and consider a more appropriate exact or score-based method.

### W-ANOVA-01: Omnibus ANOVA scope
Omnibus power does not automatically power pairwise post-hoc comparisons or multiplicity adjustments.

### W-ALPHA-01: Alpha choice
Alpha other than 0.05 is a design choice. Pre-specify it and document the Type I error trade-off.

### W-POWER-01: Target power choice
High target power can increase required sample size. This is a design trade-off, not a guarantee of a correct conclusion.

### W-EFFECT-01: Effect-size justification
Document the evidence for the target effect size using prior studies, pilot data or the smallest substantively meaningful difference.

## General interpretation limits

Power is conditional on the assumed effect, model and design. It does not guarantee that a study will detect the effect, that a statistically significant result is true, or that the estimate will be unbiased. A larger sample does not repair poor measurement, confounding, selection bias, non-representativeness or informative missingness.

A recruitment inflation calculation is not a substitute for an appropriate statistical model. Clearly separate base analyzable sample, adjustment assumptions and operational recruitment target.
