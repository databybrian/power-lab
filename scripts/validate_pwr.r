library(pwr)
cat("R:", R.version.string, "pwr:", as.character(packageVersion("pwr")), "\n")

rows <- list(
  data.frame(
    case_id = "TT-IND-01",
    power = pwr.t.test(n = 64, d = 0.5, sig.level = 0.05, type = "two.sample", alternative = "two.sided")$power,
    n_per_group = pwr.t.test(d = 0.5, sig.level = 0.05, power = 0.8, type = "two.sample", alternative = "two.sided")$n
  ),
  data.frame(
    case_id = "TT-PAIRED-01",
    power = pwr.t.test(n = 34, d = 0.5, sig.level = 0.05, type = "paired", alternative = "two.sided")$power,
    n_per_group = pwr.t.test(d = 0.5, sig.level = 0.05, power = 0.8, type = "paired", alternative = "two.sided")$n
  ),
  data.frame(
    case_id = "ANOVA-1W-01",
    power = pwr.anova.test(k = 3, n = 53, f = 0.25, sig.level = 0.05)$power,
    n_per_group = pwr.anova.test(k = 3, f = 0.25, sig.level = 0.05, power = 0.8)$n
  ),
  data.frame(
    case_id = "PROP-2-01-H",
    power = pwr.2p.test(h = ES.h(0.5, 0.3), n = 94, sig.level = 0.05, alternative = "two.sided")$power,
    n_per_group = pwr.2p.test(h = ES.h(0.5, 0.3), sig.level = 0.05, power = 0.8, alternative = "two.sided")$n
  )
)
print(do.call(rbind, rows))