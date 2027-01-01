// R and Python reference code for the one-group calculations. No DOM, so tests can run it.
export function singleCode(id, name, x, design = null) {
  const head = `# Power Lab | Plan with evidence | An Axorient product.\n\n# Method: ${name}\n# Reference code. It is not the code the browser runs.\n`;
  const R = {
    mean: `n <- 2\nwhile (qt(1 - ${x.alpha}/2, n - 1) * ${x.sd} / sqrt(n) > ${x.margin}) n <- n + 1\nprint(n)`,
    prop: `n <- max(2, ceiling(qnorm(1 - ${x.alpha}/2)^2 * ${x.p} * (1 - ${x.p}) / ${x.margin}^2))\nprint(n)`,
    bench: `power_at <- function(n) {\n  a <- qnorm(1 - ${x.alpha}/2) * sqrt(${x.p0} * (1 - ${x.p0}))\n  d <- (${x.p1} - ${x.p0}) * sqrt(n)\n  q <- sqrt(${x.p1} * (1 - ${x.p1}))\n  pnorm((d - a) / q) + pnorm((-d - a) / q)\n}\nn <- 2\nwhile (power_at(n) < ${x.power}) n <- n + 1\nprint(c(n, power_at(n)))`
  }[id];
  const py = {
    mean: `from math import sqrt\nfrom scipy.stats import t\n\nn = 2\nwhile t.ppf(1 - ${x.alpha}/2, n - 1) * ${x.sd} / sqrt(n) > ${x.margin}:\n    n += 1\nprint("RESULT", n)`,
    prop: `from math import ceil\nfrom scipy.stats import norm\n\nn = max(2, ceil(norm.ppf(1 - ${x.alpha}/2)**2 * ${x.p} * (1 - ${x.p}) / ${x.margin}**2))\nprint("RESULT", n)`,
    bench: `from math import sqrt\nfrom scipy.stats import norm\n\ndef power_at(n):\n    a = norm.ppf(1 - ${x.alpha}/2) * sqrt(${x.p0} * (1 - ${x.p0}))\n    d = (${x.p1} - ${x.p0}) * sqrt(n)\n    q = sqrt(${x.p1} * (1 - ${x.p1}))\n    return norm.cdf((d - a) / q) + norm.cdf((-d - a) / q)\n\nn = 2\nwhile power_at(n) < ${x.power}:\n    n += 1\nprint("RESULT", n)`
  }[id];
  const plan = design ? designCode(design) : { r: '', py: '' };
  return { r: `${head}\n${R}\n${plan.r}`, py: `${head}\n${py}\n${plan.py}` };
}

// Sampling design steps, appended after the simple-random-sample size n.
function designCode({ cluster, N, strata, method, r }) {
  const { m, icc, cv } = cluster || {};
  const weights = strata && strata.map(s => method === 'neyman' ? `${s.size} * ${s.sd}` : `${s.size}`).join(', ');
  const py = ['', '# Sampling design', 'from math import ceil',
    `deff = ${cluster ? `1 + ((${cv}**2 + 1) * ${m} - 1) * ${icc}` : 1}`, 'size = n * deff',
    ...(N !== null ? [`size = size / (1 + (size - 1) / ${N})`] : []),
    'total = ceil(size - 1e-9)',
    ...(strata ? [`weights = [${weights}]`, 'parts = [ceil(total * w / sum(weights) - 1e-9) for w in weights]'] : ['parts = [total]']),
    `approach = [ceil(a / (1 - ${r}) - 1e-9) for a in parts]`,
    `clusters = ${cluster ? `[ceil(a / ${m} - 1e-9) for a in approach]` : '[0]'}`,
    'print("PLAN", sum(parts), sum(approach), sum(clusters))', ''].join('\n');
  const R = ['', '# Sampling design',
    `deff <- ${cluster ? `1 + ((${cv}^2 + 1) * ${m} - 1) * ${icc}` : 1}`, 'size <- n * deff',
    ...(N !== null ? [`size <- size / (1 + (size - 1) / ${N})`] : []),
    'total <- ceiling(size - 1e-9)',
    ...(strata ? [`weights <- c(${weights})`, 'parts <- ceiling(total * weights / sum(weights) - 1e-9)'] : ['parts <- total']),
    `approach <- ceiling(parts / (1 - ${r}) - 1e-9)`,
    `clusters <- ${cluster ? `ceiling(approach / ${m} - 1e-9)` : 0}`,
    'cat("PLAN", sum(parts), sum(approach), sum(clusters), "\\n")', ''].join('\n');
  return { r: R, py };
}
