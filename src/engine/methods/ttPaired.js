import { assertAlternative, assertFinitePositive, assertProbabilityOpen01, assertPowerAboveAlpha, PowerLabError } from '../errors.js';
import { noncentralTCdf, solveMonotoneRoot, tQuantile } from '../math/special.js';

// Paired t-test on within-pair differences: noncentral t, df = pairs - 1.
// Foundational: Student (1908). Calculation: Cohen (1988).

export function ttPairedPower({n,dz,alpha=0.05,alternative='two-sided'}) {
  if(!Number.isInteger(n)||n<2) throw new PowerLabError('DOMAIN_ERROR','n must be an integer >= 2.',{n});
  assertFinitePositive(dz,'dz');assertProbabilityOpen01(alpha,'alpha');assertAlternative(alternative);
  const df=n-1,ncp=dz*Math.sqrt(n);
  if(alternative==='one-sided') return noncentralTCdf(tQuantile(alpha,df),df,-ncp);
  const critical=-tQuantile(alpha/2,df);
  return noncentralTCdf(-critical,df,ncp)+noncentralTCdf(-critical,df,-ncp);
}
export function ttPairedSampleSize({dz,power,alpha=0.05,alternative='two-sided'}) {
  assertFinitePositive(dz,'dz');assertPowerAboveAlpha(power,alpha);assertAlternative(alternative);
  const continuousPower=(n)=>{
    const df=n-1,ncp=dz*Math.sqrt(n),critical=-tQuantile(alternative==='one-sided'?alpha:alpha/2,df);
    return alternative==='one-sided'?noncentralTCdf(-critical,df,-ncp):
      noncentralTCdf(-critical,df,ncp)+noncentralTCdf(-critical,df,-ncp);
  };
  const minN=2,minPower=ttPairedPower({n:minN,dz,alpha,alternative});
  if(minPower>=power)return {methodId:'PL-TT-PAIRED-01',nExact:minN,n:minN,totalAnalyzable:minN,achievedPower:minPower,minimumAtBoundary:true};
  let hi=4;
  while(continuousPower(hi)<power){
    hi*=2;
    if(hi>1e8) throw new PowerLabError('NON_CONVERGENCE','PL-TT-PAIRED-01 could not bracket the requested power.',{hi,power,dz});
  }
  const nExact=solveMonotoneRoot(n=>continuousPower(n)-power,2,hi,{label:'PL-TT-PAIRED-01'});
  let n=Math.ceil(nExact);
  while(ttPairedPower({n,dz,alpha,alternative})<power){
    n+=1;
    if(n>1e8) throw new PowerLabError('NON_CONVERGENCE','PL-TT-PAIRED-01 integer verification exceeded limit.',{n});
  }
  return {methodId:'PL-TT-PAIRED-01',nExact,n,totalAnalyzable:n,achievedPower:ttPairedPower({n,dz,alpha,alternative}),minimumAtBoundary:false};
}
