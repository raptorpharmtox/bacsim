import assert from 'node:assert/strict';
import {example,nextBeverageName,gammaParams,ethanolGrams,beverageGrams,volumeInMl,watson,run,simulateOne,makeGrid,intervalDoses,validate,summarize} from '../src/model.mjs';
const close=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
assert.deepEqual(example.events.map(e=>e.name),['Beverage 1','Beverage 2','Beverage 3']);
assert.equal(nextBeverageName(example.events),'Beverage 4');
assert.equal(nextBeverageName([example.events[0],example.events[2]]),'Beverage 4');
const g=gammaParams(19,5);close(g.shape,14.44);close(g.rate,.76);
close(ethanolGrams(5*29.5735,12),14.0000949,1e-5);close(ethanolGrams(5,12,'fl_oz'),14.0000949,1e-5);close(ethanolGrams(5,12,'fl_oz'),ethanolGrams(147.8675,12,'ml'));
const c={...example,iterations:2000};
const w=watson(c);close(w.mean,2.447-.09516*40+.1074*175+.3362*80);
const path=[];
simulateOne(.7,19,1,80,[{dt:60,fasting:60,fed:0},{dt:60,fasting:0,fed:0}],(i,x)=>path.push(x));
close(path[1],(60/(80*.7)-.19)/10);close(path[2],path[1]-.019);
const z=[];simulateOne(.7,19,1,80,[{dt:60,fasting:0,fed:0}],(i,x)=>z.push(x));assert.deepEqual(z,[0,-.019]);
// Exact same sampled beta and rho reused in direct R-style calculations.
const times=makeGrid(c);assert.ok([0,30,45,75,105,135,480].every(t=>times.includes(t)));assert.equal(times.length,97);
const r=run(c),r2=run(c);
const metric={...c,events:c.events.map(e=>({...e,volume:volumeInMl(e.volume,e.volumeUnit),volumeUnit:'ml'}))};const legacy={...metric,events:metric.events.map(({volumeUnit,...e})=>e)};assert.deepEqual(run(metric).points,r.points);assert.deepEqual(run(legacy).points,r.points);assert.throws(()=>validate({...c,events:c.events.map(e=>({...e,volumeUnit:'gallon'}))}));assert.deepEqual(r.points,r2.points);assert.deepEqual(r.draws.beta,r2.draws.beta);
for(let i=0;i<r.paths.length;i++) for(let k=0;k<times.length;k++){
  const t=times[k], A=c.events.reduce((a,e)=>a+beverageGrams(e)*Math.max(0,Math.min(1,(t-e.start)/e.duration)),0);
  close(r.paths[i][k],(A/(c.weight*r.draws.rho[i])-.01*r.draws.beta[i]*t/60)/10);
}
close(r.parameters.beta.mean,19,.35);close(r.parameters.beta.sd,5,.35);assert.ok(r.points.at(-1).median<0);assert.ok(r.points.at(-1).negativeFraction>0);
const fed=run({...c,food:true});assert.deepEqual(r.draws.beta,fed.draws.beta);assert.ok(fed.parameters.food.mean>0);
for(let i=0;i<fed.paths.length;i++)for(let k=0;k<times.length;k++){
  const t=times[k], A=c.events.reduce((a,e)=>a+beverageGrams(e)*Math.max(0,Math.min(1,(t-e.start)/e.duration)),0);
  close(fed.paths[i][k],(A*fed.draws.food[i]/(c.weight*fed.draws.rho[i])-.01*fed.draws.beta[i]*t/60)/10);
}
const x={...c,events:[{name:'x',start:0,duration:50,volume:100,abv:10},{name:'y',start:10,duration:60,volume:200,abv:10}]};
const t=makeGrid(x),s=intervalDoses(x,t);assert.ok([0,10,50,70,480].every(x=>t.includes(x)));close(s.reduce((a,e)=>a+e.fasting,0),23.67);assert.equal(s.at(-1).fasting,0);
const f={...x,food:true,mealTime:10,mealWindow:15};validate(f);const portions=intervalDoses(f,makeGrid(f));close(portions.reduce((a,e)=>a+e.fed,0),15*(7.89/50+15.78/60));close(portions.reduce((a,e)=>a+e.fed+e.fasting,0),23.67);
assert.throws(()=>validate({...c,events:[{name:'bad',start:1000,duration:1,volume:1,abv:1}]}));
const sorted=Float64Array.from({length:100},(_,i)=>i);const hd=summarize(sorted);assert.equal(hd.lower,0);assert.equal(hd.upper,95);
console.log('PASS: R-style interval arithmetic, raw negative values, steady intake and endpoint equivalence, gamma beta, same sampled parameters across intervals, overlapping intervals, food adjustment and HDInterval-style indexing.');
