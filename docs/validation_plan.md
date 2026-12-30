# Power Lab — Statistical Validation Plan

**Status:** Planning template. No calculations are validated until test evidence is recorded. (`Implemented — Unvalidated (Stage 3 pending)`)

## 1. Validation objective
Demonstrate that each Power Lab method returns correct and reproducible results across its supported domain, including boundary conditions, rounding, adjustments, graph values and exported code.

## 2. Reference implementations
Select and pin exact versions before testing:
- R and the `pwr` package, where the exact design is supported.
- Python and `statsmodels`, where the exact design and parameterisation are supported.
- G*Power, where a genuinely equivalent test and options are available.
- Hand-calculated or published benchmark examples for independent confirmation.

## 5. Record template
| Field | Record |
| --- | --- |
| Method ID / engine version | |
| Reference software / version | |
| Test case ID | |
| Inputs | |
| Power Lab result | |
| Reference result | |
| Absolute / relative difference | |
| Tolerance and rationale | |
| Pass / fail | |
| Notes / discrepancy explanation | |
| Reviewer / date | |

## 6. Release decision
A method can be marked **Validated** only after all mandatory tests pass or every exception has a documented and approved explanation. A method with unresolved discrepancies must remain unavailable or explicitly marked experimental; it must not silently produce a standard result.

## Stage 5–6 Gate Reminder
- Stage 5 reporting/CSS helpers and Stage 6 visual polish do not clear Stage 3; all four methods remain `Implemented — Unvalidated (Stage 3 pending)` until pinned R `pwr`, Python `statsmodels`, and (where applicable) G*Power runs are recorded.
