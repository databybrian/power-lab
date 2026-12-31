EXPECTED_PWR <- "1.3-0"
if (!requireNamespace("pwr", quietly=TRUE)) stop("Install pwr before validation.")
actual <- unname(packageDescription("pwr", fields="Version"))
if (actual != EXPECTED_PWR) stop(sprintf("Expected pwr %s; found %s.", EXPECTED_PWR, actual))
cat("OS:", Sys.info()[["sysname"]], Sys.info()[["release"]], "\nR:", R.version.string, "\npwr:", actual, "\n")
alpha <- 0.05
target <- 0.80

if (!requireNamespace("powerSurvEpi", quietly=TRUE)) stop("Install powerSurvEpi before Welch validation.")
welch_version <- as.character(packageVersion("powerSurvEpi"))
if (welch_version != "0.1.5") stop(sprintf("Expected powerSurvEpi 0.1.5; found %s.", welch_version))
cat("powerSurvEpi:", welch_version, "\\n")

for (case in list(
  list(n1=104L,n2=104L,k=1,meanDiff=5,sd1=10,sd2=15,expectedPower=0.803253201842842),
  list(n1=80L,n2=120L,k=1.5,meanDiff=5,sd1=10,sd2=15,expectedPower=0.8036474882007625)
)) {
  reference_power <- powerSurvEpi::powerWelchT(n1=case$n1,n2=case$n2,meanDiff=case$meanDiff,sd1=case$sd1,sd2=case$sd2,alpha=alpha)
  if (abs(reference_power - case$expectedPower) > 1e-4) stop("Welch fixed-n R reference differs from SciPy benchmark")
  n1_check <- 3L
  repeat {
    n2_check <- ceiling(case$k * n1_check)
    candidate_power <- powerSurvEpi::powerWelchT(n1=n1_check,n2=n2_check,meanDiff=case$meanDiff,sd1=case$sd1,sd2=case$sd2,alpha=alpha)
    if (candidate_power >= target) break
    n1_check <- n1_check + 1L
  }
  if (n1_check != case$n1 || n2_check != case$n2) stop("Welch R integer-search result differs from expected allocation")
  cat("WELCH:", "n1 =",case$n1,"n2 =",case$n2,"reference_power =",reference_power,"search_power =",candidate_power,"\\n")
}

x <- pwr::pwr.t.test(d=.5,sig.level=alpha,power=target,type="one.sample",alternative="two.sided")$n
n <- ceiling(x)
cat("TT-ONE-01:", "n_exact =",x,"n =",n,"rounded_power =",pwr::pwr.t.test(n=n,d=.5,sig.level=alpha,type="one.sample",alternative="two.sided")$power,"\\n")

x <- pwr::pwr.t.test(d=-.5,sig.level=alpha,power=target,type="one.sample",alternative="less")$n
n <- ceiling(x)
cat("TT-ONE-01-LESS:", "n_exact =",x,"n =",n,"rounded_power =",pwr::pwr.t.test(n=n,d=-.5,sig.level=alpha,type="one.sample",alternative="less")$power,"\\n")

x <- pwr::pwr.t.test(d=0.5,sig.level=alpha,power=target,type="two.sample",alternative="two.sided")$n
n <- ceiling(x)
cat("TT-IND-01:", "n_exact =",x,"n_per_group =",n,"rounded_power =",pwr::pwr.t.test(n=n,d=.5,sig.level=alpha,type="two.sample",alternative="two.sided")$power,"\n")

x <- pwr::pwr.t.test(d=.5,sig.level=alpha,power=target,type="paired",alternative="two.sided")$n
n <- ceiling(x)
cat("TT-PAIRED-01:", "n_exact =",x,"n_pairs =",n,"rounded_power =",pwr::pwr.t.test(n=n,d=.5,sig.level=alpha,type="paired",alternative="two.sided")$power,"\n")

x <- pwr::pwr.anova.test(k=3,f=.25,sig.level=alpha,power=target)$n
n <- ceiling(x)
cat("ANOVA-1W-01:", "n_per_group_exact =",x,"n_per_group =",n,"n_total =",3*n,"rounded_power =",pwr::pwr.anova.test(k=3,n=n,f=.25,sig.level=alpha)$power,"\n")

for (case in list(c(0.05, 0.15, 0.8, 0.05, 141), c(0.3, 0.5, 0.8, 0.05, 93), c(0.3, 0.5, 0.9, 0.01, 177))) {
  fit <- power.prop.test(p1=case[1], p2=case[2], power=case[3], sig.level=case[4], strict=TRUE)
  if (ceiling(fit$n) != case[5]) stop("Pooled z-test reference differs")
  cat("PROP-2 pooled z:", case[1], case[2], "n per group =", ceiling(fit$n), "\n")
}
