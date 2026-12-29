import gamma from '@stdlib/random-base-gamma';
import normal from '@stdlib/random-base-normal';

export const VERSION='1.0.6';
export const example={
  sex:'male', age:40, height:175, weight:80, betaMean:19, betaSd:5,
  iterations:10000, seed:530727, hours:8, step:5, food:false, mealTime:-30, mealWindow:240,
  events:[{name:'Beverage 1', start:0,duration:30,volume:12,volumeUnit:'fl_oz',abv:5},{name:'Beverage 2',start:45,duration:30,volume:5,volumeUnit:'fl_oz',abv:12},{name:'Beverage 3',start:105,duration:30,volume:12,volumeUnit:'fl_oz',abv:5}]
};
// Keep automatically generated labels numbered and avoid duplicates after deletion.
export function nextBeverageName(events){
  const names=new Set(events.map(e=>e.name));
  let i=events.length+1;
  while(names.has('Beverage '+i))i++;
  return 'Beverage '+i;
}
export const gammaParams=(mean,sd)=>({shape:(mean/sd)**2,rate:mean/(sd*sd)});
export const ML_PER_FL_OZ=29.5735;
export const volumeInMl=(volume,unit='ml')=>unit==='fl_oz'?volume*ML_PER_FL_OZ:volume;
export const ethanolGrams=(volume,abvPercent,unit='ml')=>volumeInMl(volume,unit)*(abvPercent/100)*0.789;
export const beverageGrams=e=>ethanolGrams(e.volume,e.abv,e.volumeUnit??'ml');
export function watson(c){
  return c.sex==='male' ? {mean:2.447-.09516*c.age+.1074*c.height+.3362*c.weight,sd:3.78,bloodMean:78.18,bloodSd:1.09} :
    {mean:-2.097+.1069*c.height+.2466*c.weight,sd:3.60,bloodMean:79.37,bloodSd:1.15};
}
export function validate(c){
  const check=(name,min,max,integer=false)=>{const x=c[name];if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max||(integer&&!Number.isInteger(x)))throw new Error(name+' must be '+(integer?'an integer ':'')+'between '+min+' and '+max+'.');};
  if(!['male','female'].includes(c.sex))throw new Error('Select a Watson equation.');
  check('age',18,100);check('height',120,220);check('weight',35,250);check('betaMean',1,100);check('betaSd',.1,30);
  check('iterations',100,50000,true);check('seed',1,4294967295,true);check('hours',1,24);check('step',1,15,true);
  if(![1,5,10,15].includes(c.step))throw new Error('Unsupported output spacing.');
  if(c.iterations*(c.hours*60/c.step+(c.events?.length||0)*2+5)>9e6)throw new Error('Too many time points for the selected sample size. Increase output spacing or reduce iterations.');
  if(typeof c.food!=='boolean')throw new Error('Food toggle must be true or false.');
  if(c.food){check('mealTime',-1440,c.hours*60);check('mealWindow',1,1440);}
  if(!Array.isArray(c.events)||!c.events.length||c.events.length>50)throw new Error('Enter 1–50 drinking events.');
  c.events.forEach((e,i)=>{
    if(typeof e.name!=='string'||e.name.length>80)throw new Error('Invalid event name.');
    for(const [k,lo,hi] of [['start',0,c.hours*60],['duration',1,1440],['abv',0,100]])
      if(typeof e[k]!=='number'||!Number.isFinite(e[k])||e[k]<lo||e[k]>hi)throw new Error('Event '+(i+1)+': '+k+' is out of range.');
    if(!['ml','fl_oz'].includes(e.volumeUnit??'ml'))throw new Error('Event '+(i+1)+': select mL or US fl oz.');
    const ml=volumeInMl(e.volume,e.volumeUnit??'ml');
    if(typeof e.volume!=='number'||!Number.isFinite(ml)||ml<1-1e-8||ml>5000+1e-8)throw new Error('Event '+(i+1)+': volume must be between 1 and 5,000 mL (or equivalent US fl oz).');
    if(e.start+e.duration>c.hours*60)throw new Error('Event '+(i+1)+' ends after the simulation horizon.');
  });
  if(Math.min(...c.events.map(e=>e.start))!==0)throw new Error('Set the first drinking interval to start at 0 minutes, as in the R model.');
  if(watson(c).mean<=0)throw new Error('Watson mean must be positive.');
}
const nextSeed=(seed,i)=>{let z=(seed+Math.imul(i,0x9e3779b9))>>>0;z=Math.imul(z^(z>>>16),0x21f0aaad);z=Math.imul(z^(z>>>15),0x735a2d97);return ((z^(z>>>15))>>>0)||1;};
function meanSd(v){let m=0,m2=0,n=0;for(const x of v){n++;let d=x-m;m+=d/n;m2+=d*(x-m);}return {mean:m,sd:Math.sqrt(m2/(n-1))};}
export function foodGenerator(seed){
  const samples=new Float64Array(30000);
  [[10.36,.005862],[4.538,.002803],[9.785,.007704]].forEach(([a,b],j)=>{
    const rng=gamma.factory(a,b,{seed:nextSeed(seed,10+j)});
    for(let i=0;i<10000;i++)samples[j*10000+i]=rng();
  });
  const {mean,sd}=meanSd(samples), {shape,rate}=gammaParams(mean,sd);
  const fed=gamma.factory(shape,rate,{seed:nextSeed(seed,13)}), fasting=gamma.factory(31.49,.009811,{seed:nextSeed(seed,14)});
  return {shape,rate,draw:()=>fed()/fasting()};
}
export function summarize(arr){
  const stats=meanSd(arr); arr.sort();
  const n=arr.length, span=Math.min(n-1,Math.ceil(n*.95));
  let best=0,bestWidth=Infinity;
  for(let i=0;i+span<n;i++){const width=arr[i+span]-arr[i];if(width<bestWidth){best=i;bestWidth=width;}}
  const q=p=>{const j=(n-1)*p,k=Math.floor(j);return arr[k]+(arr[Math.min(n-1,k+1)]-arr[k])*(j-k);};
  return {...stats,median:q(.5),lower:arr[best],upper:arr[best+span],q025:q(.025),q975:q(.975)};
}
// Constant ethanol intake during each specified drinking interval.
export function makeGrid(c){
  const end=c.hours*60,times=new Set([0,end]);
  for(let t=c.step;t<end;t+=c.step)times.add(t);
  for(const e of c.events){times.add(e.start);times.add(e.start+e.duration);}
  if(c.food)for(const t of [c.mealTime,c.mealTime+c.mealWindow])if(t>0&&t<end)times.add(t);
  return [...times].sort((a,b)=>a-b);
}
export function intervalDoses(c,times){
  return times.slice(1).map((t,i)=>{
    const a=times[i],dt=t-a;
    let fasting=0,fed=0;
    for(const e of c.events){
      const from=Math.max(a,e.start),to=Math.min(t,e.start+e.duration);
      if(to<=from)continue;
      const rate=beverageGrams(e)/e.duration;
      const fedMinutes=c.food?Math.max(0,Math.min(to,c.mealTime+c.mealWindow)-Math.max(from,c.mealTime)):0;
      fed+=rate*fedMinutes;fasting+=rate*(to-from-fedMinutes);
    }
    return {dt,fasting,fed};
  });
}
export function simulateOne(rho,beta,factor,weight,segments,visit){
  let concentration=0;visit(0,0);
  for(let k=0;k<segments.length;k++){
    const {dt,fasting,fed}=segments[k];
    concentration=concentration+(fasting+factor*fed)/(weight*rho)-.01*beta*dt/60;
    visit(k+1,concentration/10);
  }
}
export function run(c,onProgress=()=>{}){
  c={...c,step:c.step??5,events:Array.isArray(c.events)?c.events.map(e=>({...e,volumeUnit:e.volumeUnit??'ml'})):c.events};
  validate(c);
  const n=c.iterations, times=makeGrid(c), segments=intervalDoses(c,times);
  const values=times.map(()=>new Float64Array(n)), rhoDraws=new Float64Array(n),betaDraws=new Float64Array(n),foodDraws=c.food?new Float64Array(n):null;
  const w=watson(c), gp=gammaParams(c.betaMean,c.betaSd);
  const br=gamma.factory(gp.shape,gp.rate,{seed:nextSeed(c.seed,1)});
  const tbw=normal.factory(w.mean,w.sd,{seed:nextSeed(c.seed,2)});
  const blood=normal.factory(w.bloodMean,w.bloodSd,{seed:nextSeed(c.seed,3)});
  const f=c.food?foodGenerator(c.seed):null;
  let nonphysical=0;
  const paths=Array.from({length:Math.min(n,20)},()=>new Float64Array(times.length));
  for(let i=0;i<n;i++){
    const t=tbw(),b=blood(),rho=(t/c.weight)/(b*1.055/100);
    const beta=br(),factor=f?f.draw():1;
    if(!Number.isFinite(rho)||rho===0||!Number.isFinite(beta)||!Number.isFinite(factor))throw new Error("Nonfinite or singular parameter draw; no resampling was performed.");
    if(t<=0||b<=0||b>100)nonphysical++;
    rhoDraws[i]=rho;betaDraws[i]=beta;if(foodDraws)foodDraws[i]=factor;
    simulateOne(rho,beta,factor,c.weight,segments,(j,x)=>{values[j][i]=x;if(i<paths.length)paths[i][j]=x;});
    if(i%Math.max(1,Math.floor(n/20))===0)onProgress(Math.round(80*i/n));
  }
  const points=values.map((arr,i)=>{if(i%20===0)onProgress(80+Math.round(15*i/values.length));let negative=0;for(const v of arr)if(v<0)negative++;return {t:times[i],negativeFraction:negative/n,...summarize(arr)};});
  const rhoStats=summarize(rhoDraws.slice()),betaStats=summarize(betaDraws.slice()),foodStats=foodDraws?summarize(foodDraws.slice()):null;
  onProgress(100);
  return {version:VERSION,nonphysical,config:c,points,paths,parameters:{rho:rhoStats,beta:betaStats,food:foodStats},draws:{rho:rhoDraws,beta:betaDraws,food:foodDraws},foodFit:f?{shape:f.shape,rate:f.rate}:null,totalGrams:c.events.reduce((sum,e)=>sum+beverageGrams(e),0)};
}
