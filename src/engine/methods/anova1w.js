import { assertFinitePositive, assertProbabilityOpen01, assertPowerAboveAlpha, PowerLabError } from '../errors.js';
import { fQuantileUpperTail, noncentralFSurvival, solveMonotoneRoot } from '../math/special.js';

// Balanced one-way ANOVA omnibus F-test: noncentral F, lambda = N * f^2.
// Foundational: Fisher (1925). Calculation: Cohen (1988).

export function anova1wPower({nPerGroup,groups,f,alpha=0.05}) {
  if(!Number.isInteger(groups)||groups<2) throw new PowerLabError('DOMAIN_ERROR','groups must be an integer >= 2.',{groups});
  if(!Number.isInteger(nPerGroup)||nPerGroup<2) throw new PowerLabError('DOMAIN_ERROR','nPerGroup must be an integer >= 2.',{nPerGroup});
  assertFinitePositive(f,'f');assertProbabilityOpen01(alpha,'alpha');
  const df1=groups-1,df2=groups*(nPerGroup-1),lambda=groups*nPerGroup*f*f;
  return noncentralFSurvival(fQuantileUpperTail(alpha,df1,df2),df1,df2,lambda);
}
export function anova1wSampleSize({groups,f,power,alpha=0.05}) {
  if(!Number.isInteger(groups)||groups<2) throw new PowerLabError('DOMAIN_ERROR','groups must be an integer >= 2.',{groups});
  assertFinitePositive(f,'f');assertPowerAboveAlpha(power,alpha);
  const continuousPower=(n)=>{
    const df1=groups-1,df2=groups*(n-1),lambda=groups*n*f*f;
    return noncentralFSurvival(fQuantileUpperTail(alpha,df1,df2),df1,df2,lambda);
  };
  const minPerGroup=2,minPower=anova1wPower({nPerGroup:minPerGroup,groups,f,alpha});
  if(minPower>=power)return {methodId:'PL-ANOVA-1W-01',nPerGroupExact:minPerGroup,nPerGroup:minPerGroup,totalAnalyzable:groups*minPerGroup,achievedPower:minPower,minimumAtBoundary:true};
  let hi=4;
  while(continuousPower(hi)<power){
    hi*=2;
    if(hi>1e8) throw new PowerLabError('NON_CONVERGENCE','PL-ANOVA-1W-01 could not bracket the requested power.',{hi,power,f,groups});
  }
  const nPerGroupExact=solveMonotoneRoot(n=>continuousPower(n)-power,2,hi,{label:'PL-ANOVA-1W-01'});
  let nPerGroup=Math.ceil(nPerGroupExact);
  while(anova1wPower({nPerGroup,groups,f,alpha})<power){
    nPerGroup+=1;
    if(nPerGroup>1e8) throw new PowerLabError('NON_CONVERGENCE','PL-ANOVA-1W-01 integer verification exceeded limit.',{nPerGroup});
  }
  return {methodId:'PL-ANOVA-1W-01',nPerGroupExact,nPerGroup,totalAnalyzable:groups*nPerGroup,
    achievedPower:anova1wPower({nPerGroup,groups,f,alpha})};
}
