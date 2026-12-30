import scipy
from scipy.stats import binom

if scipy.__version__ != "1.17.0":
    raise RuntimeError("Expected SciPy 1.17.0")
print("SciPy:", scipy.__version__)

def conditional_power(discordant, q, alpha, alternative):
    if discordant == 0:
        return 0.0
    if alternative == "two-sided":
        critical = -1
        for x in range(discordant // 2 + 1):
            if 2 * binom.cdf(x, discordant, 0.5) <= alpha:
                critical = x
            else:
                break
        if critical < 0:
            return 0.0
        return float(binom.cdf(critical, discordant, q) + binom.sf(discordant - critical - 1, discordant, q))
    if alternative == "greater":
        critical = next((x for x in range(discordant + 1) if binom.sf(x - 1, discordant, 0.5) <= alpha), discordant + 1)
        return 0.0 if critical > discordant else float(binom.sf(critical - 1, discordant, q))
    critical = max((x for x in range(discordant + 1) if binom.cdf(x, discordant, 0.5) <= alpha), default=-1)
    return 0.0 if critical < 0 else float(binom.cdf(critical, discordant, q))

def mcnemar_power(n, p12, p21, alpha=.05, alternative="two-sided"):
    p_disc = p12 + p21
    if p_disc == 0:
        return 0.0
    q = p12 / p_disc
    return sum(binom.pmf(d, n, p_disc) * conditional_power(d, q, alpha, alternative) for d in range(n + 1))

cases = [
    (.15, .45, "two-sided", 56, .8053944779169214),
    (.45, .15, "greater", 44, .8009633700133241),
]
for p12, p21, alternative, expected_n, expected_power in cases:
    n = 2
    while mcnemar_power(n, p12, p21, alternative=alternative) < .8:
        n += 1
        if n > 5000:
            raise RuntimeError("McNemar search exceeded 5000 pairs")
    power = mcnemar_power(n, p12, p21, alternative=alternative)
    previous = mcnemar_power(n - 1, p12, p21, alternative=alternative)
    assert n == expected_n, (n, expected_n)
    assert abs(power - expected_power) <= 1e-8, (power, expected_power)
    assert previous < .8
    print("MCNEMAR:", {"alternative": alternative, "n_pairs": n, "power": power, "previous_power": previous})
