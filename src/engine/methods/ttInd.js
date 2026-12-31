import { ceilSafe } from '../round.js';
import { assertAlternative, assertFinitePositive, assertProbabilityOpen01, assertPowerAboveAlpha, PowerLabError } from '../errors.js';
import { noncentralTCdf, solveMonotoneRoot, tQuantile } from '../math/special.js';

// Independent t-test, pooled variance: noncentral t, df = n1 + n2 - 2.
// Foundational: Student (1908). Calculation: Cohen (1988).

export function ttIndPower({n1,n2,d,alpha=0.05,alternative='two-sided'}) {
  if(!Number.isInteger(n1)||n1<2||!Number.isInteger(n2)||n2<2) throw new PowerLabError('DOMAIN_ERROR','n1 and n2 must be integers >= 2.',{n1,n2});
  assertFinitePositive(d,'d'); assertProbabilityOpen01(alpha,'alpha'); assertAlternative(alternative);
  const df=n1+n2-2,ncp=d*Math.sqrt((n1*n2)/(n1+n2));
  if(alternative==='one-sided') return noncentralTCdf(tQuantile(alpha,df),df,-ncp);
  const critical=-tQuantile(alpha/2,df);
  return noncentralTCdf(-critical,df,ncp)+noncentralTCdf(-critical,df,-ncp);
}
export function ttIndSampleSize({d,power,alpha=0.05,k=1,alternative='two-sided'}) {
  assertFinitePositive(d,'d'); assertPowerAboveAlpha(power,alpha);
  assertFinitePositive(k,'k'); assertAlternative(alternative);
  const continuousPower=(n1)=>{
    const n2=k*n1,df=n1+n2-2,ncp=d*Math.sqrt((n1*n2)/(n1+n2));
    const critical=-tQuantile(alternative==='one-sided'?alpha:alpha/2,df);
    return alternative==='one-sided'?noncentralTCdf(-critical,df,-ncp):
      noncentralTCdf(-critical,df,ncp)+noncentralTCdf(-critical,df,-ncp);
  };
  const minN1=Math.max(2,Math.ceil(2/k)),minN2=ceilSafe(k*minN1);
  const minPower=ttIndPower({n1:minN1,n2:minN2,d,alpha,alternative});
  if(minPower>=power)return {methodId:'PL-TT-IND-01',n1Exact:minN1,n1:minN1,n2:minN2,totalAnalyzable:minN1+minN2,achievedPower:minPower,minimumAtBoundary:true};
  let hi=4;
  while(continuousPower(hi)<power){
    hi*=2;
    if(hi>1e8) throw new PowerLabError('NON_CONVERGENCE','PL-TT-IND-01 could not bracket the requested power.',{hi,power,d,k});
  }
  const n1Exact=solveMonotoneRoot(n=>continuousPower(n)-power,minN1,hi,{label:'PL-TT-IND-01'});
  let n1=Math.ceil(n1Exact),n2=ceilSafe(k*n1);
  while(ttIndPower({n1,n2,d,alpha,alternative})<power){
    n1+=1;n2=ceilSafe(k*n1);
    if(n1>1e8) throw new PowerLabError('NON_CONVERGENCE','PL-TT-IND-01 integer verification exceeded limit.',{n1});
  }
  return {methodId:'PL-TT-IND-01',n1Exact,n1,n2,totalAnalyzable:n1+n2,
    achievedPower:ttIndPower({n1,n2,d,alpha,alternative})};
}
