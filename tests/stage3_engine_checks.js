import assert from 'node:assert/strict';
import {applyAdjustments,buildPowerCurve,ENGINE_REGISTRY,PowerLabError,prop2Power,prop2SampleSize} from '../src/engine/index.js';
import {applyAttritionToAllocation} from '../src/engine/adjustments.js';
import {ttIndPower,ttIndSampleSize} from '../src/engine/methods/ttInd.js';
import {ttPairedPower,ttPairedSampleSize} from '../src/engine/methods/ttPaired.js';
import {anova1wPower,anova1wSampleSize} from '../src/engine/methods/anova1w.js';
function throws(fn,label){let error=null;try{fn();}catch(e){error=e;}assert.ok(error instanceof PowerLabError,label+': expected PowerLabError');assert.equal(error.code,'DOMAIN_ERROR');}
throws(()=>ttIndPower({n1:1,n2:20,d:.5}),'independent t domain');
throws(()=>prop2SampleSize({p1:.5,p2:.5,power:.8}),'equal proportions');
throws(()=>prop2Power({n1:20,n2:20,p1:0,p2:0}),'no variation');
throws(()=>applyAdjustments({n0Analyzable:100,attritionRate:1}),'attrition boundary');
const ind=ttIndSampleSize({d:.5,power:.8,alpha:.05,k:1});
assert.ok(ind.achievedPower>=.8);assert.equal(ind.n1,64);assert.equal(ind.n2,64);assert.ok(Math.abs(ind.achievedPower-0.8014595579)<1e-4);
assert.ok(ttIndPower({n1:ind.n1-1,n2:ind.n2-1,d:.5,alpha:.05})<.8);
const paired=ttPairedSampleSize({dz:.5,power:.8,alpha:.05});
assert.ok(paired.achievedPower>=.8);assert.equal(paired.n,34);assert.ok(Math.abs(paired.achievedPower-0.8077775013)<1e-4);
assert.ok(ttPairedPower({n:paired.n-1,dz:.5,alpha:.05})<.8);
const anova=anova1wSampleSize({groups:3,f:.25,power:.8,alpha:.05});
assert.ok(anova.achievedPower>=.8);assert.equal(anova.nPerGroup,53);assert.ok(Math.abs(anova.achievedPower-0.8048872853)<1e-4);
assert.ok(anova1wPower({nPerGroup:anova.nPerGroup-1,groups:3,f:.25,alpha:.05})<.8);
const prop=prop2SampleSize({p1:.3,p2:.5,power:.8,alpha:.05,k:1.5});
assert.equal(prop.n1,78);assert.equal(prop.n2,117);assert.ok(prop.achievedPower>=.8);assert.ok(Math.abs(prop.achievedPower-0.8004426834)<1e-6);assert.ok(prop2Power({n1:77,n2:116,p1:.3,p2:.5})<.8);
const ns=[20,40,60,80],curve=buildPowerCurve({methodId:'PL-TT-IND-01',params:{d:.5,alpha:.05,k:1},sampleSizes:ns});
curve.forEach(({n,power},i)=>{assert.equal(n,ns[i]);assert.equal(power,ENGINE_REGISTRY['PL-TT-IND-01'].power({n1:n,n2:n,d:.5,alpha:.05,alternative:'two-sided'}));});
const pc=buildPowerCurve({methodId:'PL-PROP-2-01',params:{p1:.3,p2:.5,k:1.5,alpha:.05,alternative:'two-sided'},sampleSizes:[40,60,80]});
pc.forEach(({n,power})=>assert.equal(power,prop2Power({n1:n,n2:Math.ceil(1.5*n),p1:.3,p2:.5,alpha:.05})));
const adj=applyAdjustments({n0Analyzable:ind.totalAnalyzable,cluster:{clusterSize:20,icc:.05,recruitCompleteClusters:true},attritionRate:.15});
assert.equal(adj.step2Deff,1+19*.05);assert.equal(adj.step3AttritionAdjusted,Math.ceil(adj.step2ClusterAdjusted/.85));
assert.equal(adj.step4OperationalParticipants,adj.step4Clusters*20);assert.deepEqual(adj.warnings,['W-CLUSTER-01','W-ATTRIT-01']);
// Rounding: floating-point noise must not add a participant.
assert.equal(applyAttritionToAllocation({methodId:'PL-TT-ONE-01',sampleSize:{n:21,totalAnalyzable:21},attritionRate:.3}).nRecruit,30);
assert.equal(buildPowerCurve({methodId:'PL-TT-IND-01',params:{d:.5,alpha:.05,k:1.1},sampleSizes:[50]})[0].power,ttIndPower({n1:50,n2:55,d:.5,alpha:.05}));
// McNemar: large designs calculate, impossible ones explain themselves.
const big=ENGINE_REGISTRY['PL-PROP-PAIRED-01'].sampleSize({p12:.2,p21:.22,power:.8,alpha:.05});
assert.ok(big.nPairs>5000&&big.achievedPower>=.8);
assert.throws(()=>ENGINE_REGISTRY['PL-PROP-PAIRED-01'].sampleSize({p12:.2,p21:.201,power:.8,alpha:.05}),/more than 50,000 pairs/);
console.log('Power Lab engine checks passed.');
