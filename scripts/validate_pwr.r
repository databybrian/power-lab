EXPECTED_PWR <- "1.3-0"
if (!requireNamespace("pwr", quietly=TRUE)) stop("Install pwr before validation.")
actual <- unname(packageDescription("pwr", fields="Version"))
if (actual != EXPECTED_PWR) stop(sprintf("Expected pwr %s; found %s.", EXPECTED_PWR, actual))
cat("OS:", Sys.info()[["sysname"]], Sys.info()[["release"]], "\nR:", R.version.string, "\npwr:", actual, "\n")
alpha <- 0.05
target <- 0.80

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

h <- abs(pwr::ES.h(.30,.50))
n1 <- 2L
repeat {
  n2 <- ceiling(1.5*n1)
  p <- pwr::pwr.2p2n.test(h=h,n1=n1,n2=n2,sig.level=alpha,alternative="two.sided")$power
  if (p >= target) break
  n1 <- n1+1L
}
cat("PROP-2-01-H:", "h =",h,"n1 =",n1,"n2 =",n2,"rounded_power =",p,"\n")
