# Power Lab expansion: architecture and method specification (Batch 01)

Status: approved January 1, 2027. Nothing here is implemented or validated.
Boundary: Power Lab plans a study and its analysis. It does not analyze datasets. No analysis code for complex designs until calculations and code generation are independently validated.

## 1. Five separate things
| Layer | Values |
|---|---|
| Objective | estimate a value; compare groups; measure change; evaluate an intervention |
| Design | single population; independent groups; paired or matched; repeated cross-sectional; cohort or panel; cluster-randomized; quasi-experimental |
| Method | registry entry (the current seven, then new ones) |
| Mode | sample size; power; precision (margin of error); minimum detectable effect |
| Adjustment | design effect; strata and allocation; finite population; non-response and attrition |

Analysis recommendations are derived from design, outcome and sampling. They are never typed into a method.

## 2. Study configuration (one object feeds calculator, guidance, report)
`{ objective, design, outcome: {type, name, definition}, population: {who, frame, places}, sampling: {stages, clusters, clusterSize, icc, strata, allocation: [{label, share}], selection, sameClustersBothRounds}, rounds: [{label, nonResponse}], method, mode, params, calculatorVersion }`

No personal data is collected. Labels are free text and stay in the browser.

## 3. Method declaration (every registry entry)
id; supported designs and outcome types; supported modes; inputs (unit, range, evidence or choice); outputs (analyzable, adjusted, recruit, clusters, per cluster); formula; assumptions; limitations; analysis recommendation; references (foundational, calculation, software); validation status.

A design, method and mode combination that is not declared is blocked with an explanation.

## 4. Sampling engine
Order: analyzable n from method → design effect → finite population correction → allocation across strata or rounds → non-response and attrition → round up to whole clusters. Each step is shown with its input and result. Starting point for equal clusters: DEFF = 1 + (m − 1) × ICC. Formulas for unequal clusters, finite population and Neyman allocation are to be specified from sources before coding. A design effect is not offered for cluster-randomized trials until a method for them is specified.

## 5. Suitability checks
| Level | Check |
|---|---|
| Blocking | unsupported design, method or outcome; paired method with independently sampled participants |
| Important | clustering with no ICC allowance; too few clusters; causal objective with no comparison group; baseline and endline cover different populations |
| Advisory | no sampling frame described; non-response left at zero |

The minimum number of clusters is not set; it needs a cited source.

## 6. Planning report
Study overview; sampling strategy; sample-size justification; design adjustments; power curve; analysis plan; data collection guidance; interpretation; references; validation information. It records the configuration and calculator version. Curve exports: copy image, PNG, CSV with its assumptions; PDF later.

## 7. Validation, per method or adjustment
Formula traced to a named source; agreed worked values; check against published software or simulation at normal and boundary inputs; existing seven methods unchanged (pinned values); browser test; status stays "not independently reviewed" until a statistician signs off.

## 8. Code layout
`src/engine/methods/` (one file per method), `src/engine/sampling/`, `src/planning/` (designs, checks, guidance), `src/ui/`. The existing seven methods keep their behavior.

## 9. Batch order
1. This specification.
2. Single mean and single proportion, margin of error, minimum detectable effect.
3. Design effect, ICC, strata, allocation, non-response.
4. Repeated cross-sectional design.
5. Planning report and curve exports.
6. Chi-square and matched distinct pairs.
7. ANCOVA and difference-in-differences.
8. Mixed ANOVA and repeated measures.

Each method declares its report content from the start, and the report is extended with each later design. Seek a statistician's feedback on batches 2 to 5 before building 7 and 8. Independent review runs alongside.

## 10. First worked case: country physical-activity assessment
Known: one country, students only, up to four districts, baseline 1,070, endline 1,420, independent samples about ten months apart, broadly similar age, sex and class mix, no individual tracking.
Unknown, to be labeled as assumptions: schools, classes and students per class; whether clusters repeat across rounds; selection procedure; ICC; primary outcome definition; baseline prevalence and meaningful change.
Achieved sample sizes alone do not show the study was adequately powered.

## 11. Before coding Batch 02
- Source for each new formula, agreed with worked values before coding.
- Work on a branch `expansion`, merged after tests pass.

## 12. Owner decisions for later batches (January 2, 2027)
- Batch 05 report, section "Repeated-cluster adjustment", owner wording: "The same sampling clusters may be revisited at baseline and endline, but no reduction in the design effect has been applied for this feature. Such an adjustment requires a defensible estimate of cluster autocorrelation across rounds, which was not available. The calculation therefore uses the specified clustering assumptions without credit for repeated-cluster correlation. The resulting sample requirement should be interpreted alongside the sensitivity analysis."
- Batch 05 therefore needs a sensitivity analysis before this wording is used.
- Two-stage sampling: where two levels are both sampling stages (for example, schools and classes), ask for the number of each separately. A school and a class are not interchangeable cluster units. Source and worked values to be agreed before coding.
- Cluster autocorrelation: not calculated. Two rounds mode takes no credit for repeating the same clusters, and the report says so. Hooper et al. (2016) was assessed on January 2, 2027 from secondary accounts; the original is still to be read. It addresses longitudinal cluster-randomized trials, so it is not a direct source for change between two rounds in one group. The factor 1 − r², used for a baseline-adjusted (ANCOVA) comparison, must not be applied to a simple change. Revisit only when a traced formula, a defensible source for the autocorrelation value, a matching analysis and simulation-checked worked values are agreed. Reassess for batch 07 (ANCOVA and difference-in-differences).
