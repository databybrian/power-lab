// R and Python reference code for the two-round calculations. No DOM, so tests can run it.
export function roundsCode(name, x) {
  const head = `# Power Lab | Plan with evidence | An Axorient product.\n\n# Method: ${name}\n# Reference code. It is not the code the browser runs.\n`;
  const { m, icc, cv } = x.cluster || {};
  const deff = x.cluster ? `1 + ((${cv}**2 + 1) * ${m} - 1) * ${icc}` : '1';
  const prop = x.outcome === 'prop';
  // Design effect per round (Python syntax; ** becomes ^ for R).
  const two = (a, b) => `1 + (${a} - 1) * ${x.two.icc1} + ${a} * (${b} - 1) * ${x.two.icc2}`;
  const deffs = !x.two ? [deff, deff] : x.mode === 'size' ? [1, 2].map(() => two(x.two.m, x.two.k))
    : x.counts.map(c => two(`(${c.students} / ${c.classes})`, `(${c.classes} / ${c.schools})`));
  const value = prop ? x.p2 : x.change;
  const pyPower = prop
    ? `def power_at(n1, n2, value):\n    pooled = (n1 * ${x.p1} + n2 * value) / (n1 + n2)\n    se0 = sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))\n    se1 = sqrt(${x.p1} * (1 - ${x.p1}) / n1 + value * (1 - value) / n2)\n    z = norm.ppf(1 - ${x.alpha}/2)\n    d = abs(value - ${x.p1})\n    return norm.cdf((d - z * se0) / se1) + norm.cdf((-d - z * se0) / se1)`
    : `def power_at(n1, n2, value):\n    df = n1 + n2 - 2\n    ncp = abs(value) / ${x.sd} * sqrt(n1 * n2 / (n1 + n2))\n    crit = t.ppf(1 - ${x.alpha}/2, df)\n    return nct.sf(crit, df, ncp) + nct.cdf(-crit, df, ncp)`;
  const rPower = prop
    ? `power_at <- function(n1, n2, value) {\n  pooled <- (n1 * ${x.p1} + n2 * value) / (n1 + n2)\n  se0 <- sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))\n  se1 <- sqrt(${x.p1} * (1 - ${x.p1}) / n1 + value * (1 - value) / n2)\n  z <- qnorm(1 - ${x.alpha}/2)\n  d <- abs(value - ${x.p1})\n  pnorm((d - z * se0) / se1) + pnorm((-d - z * se0) / se1)\n}`
    : `power_at <- function(n1, n2, value) {\n  df <- n1 + n2 - 2\n  ncp <- abs(value) / ${x.sd} * sqrt(n1 * n2 / (n1 + n2))\n  crit <- qt(1 - ${x.alpha}/2, df)\n  pt(crit, df, ncp, lower.tail = FALSE) + pt(-crit, df, ncp)\n}`;
  let py, r;
  if (x.mode === 'size') {
    py = `n = 2\nwhile power_at(n, n, ${value}) < ${x.power}:\n    n += 1\nanalyze = ceil(n * (${deffs[0]}) - 1e-9)\napproach = [ceil(analyze / (1 - r) - 1e-9) for r in (${x.r1}, ${x.r2})]${x.two ? `\nschools = [ceil(ceil(a / ${x.two.m} - 1e-9) / ${x.two.k} - 1e-9) for a in approach]` : ''}\nprint("RESULT", analyze, approach[0], approach[1]${x.two ? ', schools[0], schools[1]' : ''})`;
    r = `n <- 2\nwhile (power_at(n, n, ${value}) < ${x.power}) n <- n + 1\nanalyze <- ceiling(n * (${deffs[0].replaceAll('**', '^')}) - 1e-9)\napproach <- ceiling(analyze / (1 - c(${x.r1}, ${x.r2})) - 1e-9)${x.two ? `\nschools <- ceiling(ceiling(approach / ${x.two.m} - 1e-9) / ${x.two.k} - 1e-9)` : ''}\ncat("RESULT", analyze, approach${x.two ? ', schools' : ''}, "\\n")`;
  } else {
    const pyN = `n1 = floor(${x.n1} / (${deffs[0]}) + 1e-9)\nn2 = floor(${x.n2} / (${deffs[1]}) + 1e-9)`;
    const rN = `n1 <- floor(${x.n1} / (${deffs[0].replaceAll('**', '^')}) + 1e-9)\nn2 <- floor(${x.n2} / (${deffs[1].replaceAll('**', '^')}) + 1e-9)`;
    if (x.mode === 'power') {
      py = `${pyN}\nprint("RESULT", power_at(n1, n2, ${value}))`;
      r = `${rN}\ncat("RESULT", sprintf("%.8f", power_at(n1, n2, ${value})), "\\n")`;
    } else {
      const none = prop ? x.p1 : 0;
      const pyFar = prop ? 'far = 1 - 1e-9' : `far = ${x.sd} / 10\nwhile power_at(n1, n2, far) < ${x.power}:\n    far *= 2`;
      const rFar = prop ? 'far <- 1 - 1e-9' : `far <- ${x.sd} / 10\nwhile (power_at(n1, n2, far) < ${x.power}) far <- far * 2`;
      py = `${pyN}\n# Smallest ${prop ? 'second-round proportion above the first' : 'change'} reaching the target power.\n${pyFar}\nlo, hi = ${none}, far\nfor _ in range(60):\n    mid = (lo + hi) / 2\n    if power_at(n1, n2, mid) < ${x.power}:\n        lo = mid\n    else:\n        hi = mid\nprint("RESULT", hi)`;
      r = `${rN}\n# Smallest ${prop ? 'second-round proportion above the first' : 'change'} reaching the target power.\n${rFar}\nlo <- ${none}\nhi <- far\nfor (i in 1:60) {\n  mid <- (lo + hi) / 2\n  if (power_at(n1, n2, mid) < ${x.power}) lo <- mid else hi <- mid\n}\ncat("RESULT", sprintf("%.8f", hi), "\\n")`;
    }
  }
  const imports = `from math import ceil, floor, sqrt\nfrom scipy.stats import ${prop ? 'norm' : 'nct, t'}\n`;
  return { r: `${head}\n${rPower}\n\n${r}\n`, py: `${head}\n${imports}\n${pyPower}\n\n${py}\n` };
}
