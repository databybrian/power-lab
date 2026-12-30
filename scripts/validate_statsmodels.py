import math
import platform
import statsmodels
from statsmodels.stats.power import TTestIndPower, TTestPower, FTestAnovaPower, NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize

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
    exact = brentq(lambda n1: welch_power(n1, ratio*n1, mean_diff, sd1, sd2, alpha) - target, 3, 1000)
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
h = float(proportion_effectsize(p1, p2))
prop = NormalIndPower()
x = prop.solve_power(effect_size=h, nobs1=None, alpha=alpha, power=target, ratio=ratio, alternative="two-sided")
n1, n2 = math.ceil(x), math.ceil(ratio * math.ceil(x))
print("PROP-2-01-H:", {"p1": p1, "p2": p2, "h": h, "n1_exact": x, "n1": n1, "n2": n2, "rounded_power": prop.power(h, n1, alpha, ratio=n2/n1, alternative="two-sided")})
