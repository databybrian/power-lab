import { ceilSafe } from './round.js';
import { applyAdjustments } from './adjustments.js';
import { PowerLabError } from './errors.js';
import { anova1wPower, anova1wSampleSize } from './methods/anova1w.js';
import { prop2Power, prop2SampleSize } from './methods/prop2.js';
import { ttIndPower, ttIndSampleSize } from './methods/ttInd.js';
import { ttOnePower, ttOneSampleSize } from './methods/ttOne.js';
import { ttWelchPower, ttWelchSampleSize } from './methods/ttWelch.js';
import { mcnemarPower, mcnemarSampleSize } from './methods/propPaired.js';
import { ttPairedPower, ttPairedSampleSize } from './methods/ttPaired.js';
import { chiIndPower, chiIndSampleSize, chiGofPower, chiGofSampleSize } from './methods/chisq.js';
export const ENGINE_REGISTRY=Object.freeze({
'PL-TT-ONE-01':{power:ttOnePower,sampleSize:ttOneSampleSize},
'PL-TT-WELCH-01':{power:ttWelchPower,sampleSize:ttWelchSampleSize},
'PL-PROP-PAIRED-01':{power:mcnemarPower,sampleSize:mcnemarSampleSize},
'PL-TT-IND-01':{power:ttIndPower,sampleSize:ttIndSampleSize},
'PL-TT-PAIRED-01':{power:ttPairedPower,sampleSize:ttPairedSampleSize},
'PL-ANOVA-1W-01':{power:anova1wPower,sampleSize:anova1wSampleSize},
'PL-PROP-2-01':{power:prop2Power,sampleSize:prop2SampleSize},
'PL-CHI-IND-01':{power:chiIndPower,sampleSize:chiIndSampleSize},
'PL-CHI-GOF-01':{power:chiGofPower,sampleSize:chiGofSampleSize}
});
export function buildPowerCurve({methodId,params,sampleSizes}){
 const entry=ENGINE_REGISTRY[methodId];
 if(!entry)throw new PowerLabError('DOMAIN_ERROR','Unknown methodId: '+methodId,{methodId});
 if(!Array.isArray(sampleSizes)||!sampleSizes.length)throw new PowerLabError('DOMAIN_ERROR','sampleSizes must be a non-empty array.',{sampleSizes});
 return sampleSizes.map(n=>{
  let p;
  if(methodId==='PL-TT-ONE-01')p={...params,n};
  else if(methodId==='PL-PROP-PAIRED-01')p={...params,nPairs:n};
  else if(methodId==='PL-TT-WELCH-01')p={...params,n1:n,n2:ceilSafe(params.k*n)};
  else if(methodId==='PL-TT-IND-01')p={...params,n1:n,n2:Math.max(2,ceilSafe((params.k??1)*n))};
  else if(methodId==='PL-PROP-2-01')p={...params,n1:n,n2:Math.max(1,ceilSafe((params.k??1)*n))};
  else if(methodId==='PL-ANOVA-1W-01')p={...params,nPerGroup:n};
  else p={...params,n};
  return {n,power:entry.power(p)};
 });
}
export {applyAdjustments,PowerLabError,prop2Power,prop2SampleSize};
