import math
import platform
import statsmodels
from statsmodels.stats.power import TTestIndPower, TTestPower, FTestAnovaPower

EXPECTED_STATSMODELS = "0.14.6"
if statsmodels.__version__ != EXPECTED_STATSMODELS:
    raise RuntimeError(f"Expected statsmodels {EXPECTED_STATSMODELS}; found {statsmodels.__version__}.")
print("OS:", platform.platform())
print("Python:", platform.python_version())
print("statsmodels:", statsmodels.__version__)
alpha, target = 0.05, 0.80

import scipy
from scipy.optimize import brentq
from scipy.stats import nct, t
print("SciPy:", scipy.__version__)
if scipy.__version__ != "1.17.0":
    raise RuntimeError("Expected SciPy 1.17.0")

def welch_power(n1, n2, mean_diff, sd1, sd2, alpha):
    v1, v2 = sd1**2 / n1, sd2**2 / n2
    df = (v1 + v2)**2 / (v1**2 / (n1 - 1) + v2**2 / (n2 - 1))
    ncp = mean_diff / math.sqrt(v1 + v2)
    critical = t.ppf(1 - alpha / 2, df)
    return float(nct.cdf(-critical, df, ncp) + nct.sf(critical, df, ncp))

for mean_diff, sd1, sd2, ratio, expected_n1, expected_n2, expected_power in [
    (5, 10, 15, 1, 104, 104, 0.803253201842842),
    (5, 10, 15, 1.5, 80, 120, 0.8036474882007625),
]:
    exact = brentq(lambda n1: welch_power(n1, ratio*n1, mean_diff, sd1, sd2, alpha) - target, 3, 300)
    n1 = math.ceil(exact)
    n2 = math.ceil(ratio*n1)
    achieved = welch_power(n1, n2, mean_diff, sd1, sd2, alpha)
    assert (n1, n2) == (expected_n1, expected_n2)
    assert abs(achieved - expected_power) <= 1e-4
    assert welch_power(n1 - 1, math.ceil(ratio * (n1 - 1)), mean_diff, sd1, sd2, alpha) < target
    print("WELCH:", {"n1_exact": exact, "n1": n1, "n2": n2, "power": achieved})

one = TTestPower()
for effect, alternative, label in [(0.5, "two-sided", "TT-ONE-01"), (-0.5, "smaller", "TT-ONE-01-LESS")]:
    exact = one.solve_power(effect_size=effect, nobs=None, alpha=alpha, power=target, alternative=alternative)
    n = math.ceil(float(exact))
    print(label + ":", {"n_exact": float(exact), "n": n, "rounded_power": one.power(effect, n, alpha, alternative=alternative)})

ind = TTestIndPower()
x = ind.solve_power(effect_size=0.5, nobs1=None, alpha=alpha, power=target, ratio=1.0, alternative="two-sided")
n = math.ceil(x)
print("TT-IND-01:", {"n_exact": x, "n_per_group": n, "rounded_power": ind.power(0.5, n, alpha, ratio=1.0, alternative="two-sided")})

paired = TTestPower()
x = paired.solve_power(effect_size=0.5, nobs=None, alpha=alpha, power=target, alternative="two-sided")
n = math.ceil(x)
print("TT-PAIRED-01:", {"n_exact": x, "n_pairs": n, "rounded_power": paired.power(0.5, n, alpha, alternative="two-sided")})

anova = FTestAnovaPower()
x = anova.solve_power(effect_size=0.25, nobs=None, alpha=alpha, power=target, k_groups=3)
n_group = math.ceil(x / 3)
n_total = 3 * n_group
print("ANOVA-1W-01:", {"n_total_exact": x, "n_per_group": n_group, "n_total_rounded": n_total, "rounded_power": anova.power(0.25, n_total, alpha, k_groups=3)})

p1, p2, ratio = 0.30, 0.50, 1.5
# Pooled-variance z-test, expected values from R stats::power.prop.test(strict=TRUE) for k = 1.
from statsmodels.stats.proportion import power_proportions_2indep
import math
for a, b, k, pw, al, n1, n2 in [(0.05, 0.15, 1, 0.8, 0.05, 141, 141), (0.3, 0.5, 1.5, 0.8, 0.05, 78, 117), (0.3, 0.5, 2, 0.9, 0.01, 133, 266)]:
    at = lambda n: power_proportions_2indep(a - b, b, n, ratio=math.ceil(k * n * (1 - 1e-12)) / n, alpha=al, return_results=False)
    assert at(n1) >= pw > at(n1 - 1) and math.ceil(k * n1) == n2
    print("PROP-2 pooled z:", a, b, n1, n2, at(n1))
