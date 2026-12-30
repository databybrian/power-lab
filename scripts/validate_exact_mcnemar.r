if (!requireNamespace("Exact", quietly=TRUE)) stop("Install Exact before McNemar validation.")
version <- as.character(packageVersion("Exact"))
if (version != "3.3") stop(sprintf("Expected Exact 3.3; found %s.", version))
cat("Exact:", version, "\\n")

cases <- list(
  list(p12=.15,p21=.45,alternative="two.sided",n=56,previous=55,expected=.8053944779169214),
  list(p12=.45,p21=.15,alternative="greater",n=44,previous=43,expected=.8009633700133241)
)
for (case in cases) {
  fit <- Exact::power.paired.test(
    p12=case$p12,p21=case$p21,N=case$n,alpha=.05,
    method="CM",alternative=case$alternative,tsmethod="square"
  )
  previous <- Exact::power.paired.test(
    p12=case$p12,p21=case$p21,N=case$previous,alpha=.05,
    method="CM",alternative=case$alternative,tsmethod="square"
  )
  if (abs(fit$power-case$expected)>1e-8) stop("Exact McNemar power differs from Python benchmark")
  if (previous$power>=.8) stop("Previous pair count unexpectedly reaches target power")
  cat("MCNEMAR:",case$alternative,"N =",case$n,"power =",fit$power,"previous_power =",previous$power,"\\n")
}
