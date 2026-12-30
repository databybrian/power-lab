import platform, statsmodels
from statsmodels.stats.power import TTestIndPower, TTestPower, FTestAnovaPower, NormalIndPower, zt_ind_solve_power

print("Python:", platform.python_version(), "statsmodels:", statsmodels.__version__)
print("TT-IND power:", TTestIndPower().power(effect_size=0.5, nobs1=64, alpha=0.05, ratio=1.0, alternative="two-sided"))
print("TT-PAIRED power:", TTestPower().power(effect_size=0.5, nobs=34, alpha=0.05, alternative="two-sided"))
print("ANOVA-1W power:", FTestAnovaPower().power(effect_size=0.25, nobs=3 * 53, alpha=0.05, k_groups=3))
print("PROP-2 unpooled z power:", NormalIndPower().power(effect_size=0.2, nobs1=94, alpha=0.05, ratio=1.0, alternative="two-sided"))
print("PROP-2 zt_ind_solve_power:", zt_ind_solve_power(effect_size=0.2, nobs1=94, alpha=0.05, ratio=1.0, alternative="two-sided"))