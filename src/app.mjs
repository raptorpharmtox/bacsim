import * as d3 from 'd3';
import {example, nextBeverageName, gammaParams, beverageGrams, volumeInMl, ML_PER_FL_OZ, watson, validate, VERSION} from './model.mjs';
const $=s=>document.getElementById(s), fields=['sex','age','height','weight','betaMean','betaSd','iterations','seed','hours','step','mealTime','mealWindow'];
let events=[], result=null, worker=null, currentIndex=0, dirty=false;
const clone=o=>JSON.parse(JSON.stringify(o)), fmt=(x,n=3)=>Number.isFinite(x)?x.toFixed(n):'—';
function config(){
  const c={};for(const key of fields)c[key]=key==='sex'?$(key).value:($(key).value.trim()===''?NaN:Number($(key).value));
  return {...c,food:$('food').checked,events:clone(events)};
}
function apply(c){
 for(const k of fields)$(k).value=c[k];
 $('food').checked=c.food;events=clone(c.events).map(e=>({...e,volumeUnit:e.volumeUnit??'ml'}));renderEvents();updateInputs();markDirty();
}
function markDirty(){dirty=!!result;$('stale').hidden=!dirty;if(result)$('status').textContent='Inputs changed. Run simulation to update the results.';}
function updateInputs(){
 const c=config(), g=gammaParams(c.betaMean,c.betaSd);
 $('shape').textContent=fmt(g.shape,4);$('rate').textContent=fmt(g.rate,4);
 $('tbwMean').textContent=fmt(watson(c).mean,1)+' L';
 $('foodDetails').hidden=!c.food;
 $('totalGrams').textContent=fmt(events.reduce((s,e)=>s+beverageGrams(e),0),1)+' g total ethanol';
 renderTimeline();
}
function renderEvents(){
 const tbody=$('eventRows');tbody.replaceChildren();
 events.forEach((e,i)=>{
  const tr=document.createElement('tr');
  for(const k of ['name','start','duration','volume','abv']){
   const td=document.createElement('td'), inp=document.createElement('input');
   inp.type=k==='name'?'text':'number';inp.value=e[k];inp.setAttribute('aria-label','Beverage '+(i+1)+' '+k);
   if(k==='name')inp.maxLength=80;else{inp.step=k==='volume'?'any':k==='abv'?'.1':'1';inp.min=k==='duration'?'1':'0';}
   inp.addEventListener('input',()=>{events[i][k]=k==='name'?inp.value:inp.value.trim()===''?NaN:Number(inp.value);tr.querySelector('.grams').textContent=fmt(beverageGrams(events[i]),1);updateInputs();markDirty();});
   if(k==='volume'){
    const cell=document.createElement('div');cell.className='volume-field';
    const unit=document.createElement('select');unit.setAttribute('aria-label','Beverage '+(i+1)+' volume unit');unit.title='Switch units to convert the existing volume';
    for(const [value,label] of [['fl_oz','fl oz'],['ml','mL']]){const option=document.createElement('option');option.value=value;option.textContent=label;unit.append(option);}
    unit.value=e.volumeUnit??'ml';
    unit.addEventListener('change',()=>{
      const v=events[i];const ml=volumeInMl(v.volume,v.volumeUnit??'ml');
      v.volumeUnit=unit.value;
      if(Number.isFinite(ml)){v.volume=Number((unit.value==='fl_oz'?ml/ML_PER_FL_OZ:ml).toPrecision(12));inp.value=v.volume;}
      tr.querySelector('.grams').textContent=fmt(beverageGrams(v),1);updateInputs();markDirty();
    });
    cell.append(inp,unit);td.append(cell);
   }else td.append(inp);
   tr.append(td);
  }
  const grams=document.createElement('td');grams.className='grams';grams.textContent=fmt(beverageGrams(e),1);tr.append(grams);
  const remove=document.createElement('button');remove.className='remove';remove.textContent='×';remove.type='button';remove.disabled=events.length===1;remove.setAttribute('aria-label','Remove beverage '+(i+1));remove.onclick=()=>{events.splice(i,1);renderEvents();updateInputs();markDirty();};
  const td=document.createElement('td');td.append(remove);tr.append(td);tbody.append(tr);
 });
}
function axesStyle(g){g.selectAll('text').attr('fill','#627985').attr('font-size',11);g.selectAll('line,.domain').attr('stroke','#cfdde3');}
function renderTimeline(){
 const el=d3.select('#timeline');el.selectAll('*').remove();
 const c=config(),h=34+Math.max(1,events.length)*20,w=850,m={l:105,r:18,t:9,b:21};
 const end=Math.max(60,Number.isFinite(c.hours)?c.hours*60:480,...events.map(e=>Number.isFinite(e.start+e.duration)?e.start+e.duration:0));
 const x=d3.scaleLinear().domain([0,end]).range([m.l,w-m.r]);
 const svg=el.append('svg').attr('viewBox',`0 0 ${w} ${h}`).attr('aria-label','Drinking event timeline');
 const ticks=x.ticks(8);
 svg.selectAll('.tl-grid').data(ticks).join('line').attr('x1',x).attr('x2',x).attr('y1',m.t).attr('y2',h-m.b).attr('stroke','#e1e9ed');
 if(c.food&&Number.isFinite(c.mealTime)&&Number.isFinite(c.mealWindow)){
  const a=Math.max(0,c.mealTime),b=Math.min(end,c.mealTime+c.mealWindow);
  if(b>a)svg.append('rect').attr('x',x(a)).attr('y',0).attr('width',x(b)-x(a)).attr('height',h-m.b).attr('fill','#e2f2e7');
 }
 events.forEach((e,i)=>{
  const y=m.t+i*20;svg.append('text').attr('x',m.l-9).attr('y',y+10).attr('text-anchor','end').attr('fill','#4e6974').attr('font-size',11).text((e.name||'Beverage '+(i+1)).slice(0,16));
  if(Number.isFinite(e.start)&&Number.isFinite(e.duration)&&e.duration>0)svg.append('rect').attr('x',x(Math.max(0,e.start))).attr('y',y).attr('width',Math.max(1,x(Math.max(0,e.start)+e.duration)-x(Math.max(0,e.start)))).attr('height',12).attr('rx',3).attr('fill',d3.schemeTableau10[i%10]).append('title').text(`${e.name}: ${e.start}–${e.start+e.duration} min`);
 });
 const ax=svg.append('g').attr('transform',`translate(0,${h-m.b})`).call(d3.axisBottom(x).ticks(8).tickFormat(d=>d+'m').tickSizeOuter(0));axesStyle(ax);
}
function plot(){
 if(!result)return;
 const el=d3.select('#trajectory');el.selectAll('*').remove();
 const width=850,height=350, m={l:67,r:23,t:16,b:45},p=result.points, c=result.config;
 const x=d3.scaleLinear().domain([0,c.hours*60]).range([m.l,width-m.r]);
 const max=Math.max(.01,d3.max(p,d=>Math.max(d.upper,$('showEqual').checked?d.q975:0)),...($('showPaths').checked?result.paths.map(a=>d3.max(a)):[]));
 const min=Math.min(0,d3.min(p,d=>Math.min(d.lower,$('showEqual').checked?d.q025:0)),...($('showPaths').checked?result.paths.map(a=>d3.min(a)):[]));
 const span=max-min;const y=d3.scaleLinear().domain([min-.06*span,max+.06*span]).nice().range([height-m.b,m.t]);
 const svg=el.append('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('aria-label','Calculated BAC trajectory with uncertainty');
 svg.append('g').attr('transform',`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(6).tickSize(-(width-m.l-m.r)).tickFormat(d3.format('.3f'))).call(g=>{g.select('.domain').remove();g.selectAll('line').attr('stroke','#e0e9ee');g.selectAll('text').attr('fill','#617b88').attr('font-size',11);});
 const ax=svg.append('g').attr('transform',`translate(0,${height-m.b})`).call(d3.axisBottom(x).ticks(8).tickFormat(t=>`${(t/60).toFixed(t%60===0?0:1)}h`).tickSizeOuter(0));axesStyle(ax);
 svg.append('text').attr('transform','rotate(-90)').attr('x',-(height-m.b+m.t)/2).attr('y',16).attr('text-anchor','middle').attr('fill','#607883').attr('font-size',12).text('BAC (g/dL)');
 svg.append('text').attr('x',(m.l+width-m.r)/2).attr('y',height-5).attr('text-anchor','middle').attr('fill','#607883').attr('font-size',12).text('Elapsed time');
 const plotG=svg.append('g');
 if(c.food){const a=Math.max(0,c.mealTime),b=Math.min(c.hours*60,c.mealTime+c.mealWindow);if(b>a)plotG.append('rect').attr('x',x(a)).attr('y',m.t).attr('width',x(b)-x(a)).attr('height',height-m.b-m.t).attr('fill','#e3f2e8').attr('opacity',.55);}
 c.events.forEach((e,i)=>{plotG.append('rect').attr('x',x(e.start)).attr('y',height-m.b-5-i%3*4).attr('width',x(e.start+e.duration)-x(e.start)).attr('height',3).attr('rx',1).attr('fill',d3.schemeTableau10[i%10]).append('title').text(e.name);});
 plotG.append('line').attr('x1',m.l).attr('x2',width-m.r).attr('y1',y(0)).attr('y2',y(0)).attr('stroke','#8e9ea5').attr('stroke-dasharray','4 3');
 const area=d3.area().x(d=>x(d.t)).y0(d=>y(d.lower)).y1(d=>y(d.upper));
 if($('showEqual').checked)plotG.append('path').datum(p).attr('d',d3.area().x(d=>x(d.t)).y0(d=>y(d.q025)).y1(d=>y(d.q975))).attr('fill','#d6e9e8').attr('stroke','#6daca5').attr('stroke-width',.8).attr('stroke-dasharray','3 3');
 plotG.append('path').datum(p).attr('class','hdi-band').attr('d',area).attr('fill','#c6dfef').attr('fill-opacity',.84);
 if($('showPaths').checked)for(const a of result.paths)plotG.append('path').datum(p).attr('d',d3.line().x(d=>x(d.t)).y((d,i)=>y(a[i]))).attr('fill','none').attr('stroke','#639ec2').attr('stroke-opacity',.45).attr('stroke-width',.8);
 plotG.append('path').datum(p).attr('class','median-line').attr('d',d3.line().x(d=>x(d.t)).y(d=>y(d.median))).attr('stroke','#146eae').attr('stroke-width',2.7).attr('fill','none');
 const guide=svg.append('line').attr('y1',m.t).attr('y2',height-m.b).attr('stroke','#456b82').attr('stroke-dasharray','4 4');
 const marker=svg.append('circle').attr('r',4.5).attr('fill','#146eae').attr('stroke','#fff').attr('stroke-width',1.5);
 const select=(idx)=>{currentIndex=Math.max(0,Math.min(p.length-1,idx));const pt=p[currentIndex];guide.attr('x1',x(pt.t)).attr('x2',x(pt.t));marker.attr('cx',x(pt.t)).attr('cy',y(pt.median));$('timeSelect').value=currentIndex;$('selTime').textContent=Math.floor(pt.t/60)+'h '+fmt(pt.t%60,0)+'m';$('selMedian').textContent=fmt(pt.median,4);$('selHdi').textContent=fmt(pt.lower,4)+' – '+fmt(pt.upper,4);$('negativeFraction').textContent=(pt.negativeFraction*100).toFixed(1)+'%';};
 $('timeSelect').max=p.length-1;$('timeSelect').disabled=false;$('timeSelect').oninput=()=>select(Number($('timeSelect').value));select(currentIndex);
 svg.append('rect').attr('x',m.l).attr('y',m.t).attr('width',width-m.l-m.r).attr('height',height-m.b-m.t).attr('fill','transparent').style('cursor','crosshair').on('pointermove',function(ev){const [mx]=d3.pointer(ev,svg.node());const idx=d3.bisector(d=>d.t).center(p,x.invert(mx));select(idx);}).on('click',function(ev){const [mx]=d3.pointer(ev,svg.node());select(d3.bisector(d=>d.t).center(p,x.invert(mx)));});
}
function histogram(id,values,stats,color){
 const el=d3.select('#'+id);el.selectAll('*').remove();
 const w=360,h=145,m={l:35,r:13,t:13,b:25};
 const extent=d3.extent(values),x=d3.scaleLinear().domain(extent[0]===extent[1]?[extent[0]-.1,extent[1]+.1]:extent).nice().range([m.l,w-m.r]);
 const bins=d3.bin().domain(x.domain()).thresholds(x.ticks(25))(values);
 const y=d3.scaleLinear().domain([0,d3.max(bins,d=>d.length)]).nice().range([h-m.b,m.t]);
 const svg=el.append('svg').attr('viewBox',`0 0 ${w} ${h}`);
 svg.selectAll('rect').data(bins).join('rect').attr('x',d=>x(d.x0)+.5).attr('width',d=>Math.max(0,x(d.x1)-x(d.x0)-1)).attr('y',d=>y(d.length)).attr('height',d=>y(0)-y(d.length)).attr('fill',color).attr('rx',1);
 svg.append('line').attr('x1',x(stats.median)).attr('x2',x(stats.median)).attr('y1',m.t).attr('y2',h-m.b).attr('stroke','#234e58').attr('stroke-dasharray','3 3');
 axesStyle(svg.append('g').attr('transform',`translate(0,${h-m.b})`).call(d3.axisBottom(x).ticks(5).tickSizeOuter(0)));
 axesStyle(svg.append('g').attr('transform',`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(3).tickSizeOuter(0)));
}
function showResult(r){
 result=r;dirty=false;$('stale').hidden=true;
 currentIndex=d3.maxIndex(r.points,d=>d.median);plot();
 $('rawWarning').hidden=!r.points.some(p=>p.negativeFraction>0)&&!r.nonphysical; $('rawWarning').textContent='Raw R-model outputs are preserved. Negative calculated values are not physical BAC measurements.'+(r.nonphysical?' '+r.nonphysical+' trajectories include a nonphysical normal input draw; no resampling was performed.':'');
 $('resultMeta').textContent=r.config.iterations.toLocaleString()+' iterations · seed '+r.config.seed+' · '+(r.config.food?'food adjusted':'no food adjustment');
 histogram('betaHist',r.draws.beta,r.parameters.beta,'#468bc3');histogram('rhoHist',r.draws.rho,r.parameters.rho,'#3b917f');
 const stat=(s,n)=>'Median '+fmt(s.median,n)+' · 95% HDI '+fmt(s.lower,n)+'–'+fmt(s.upper,n);
 $('betaStats').textContent=stat(r.parameters.beta,2);$('rhoStats').textContent=stat(r.parameters.rho,3);
 $('foodHistBlock').hidden=!r.draws.food;if(r.draws.food){histogram('foodHist',r.draws.food,r.parameters.food,'#8f9964');$('foodStats').textContent=stat(r.parameters.food,3);}
 $('csv').disabled=false;$('drawsCsv').disabled=false;$('runConfig').disabled=false;
}
function setBusy(on){
 $('run').disabled=on;$('cancel').hidden=!on;$('progress').hidden=!on;
}
function error(message){$('error').textContent=message;$('error').hidden=false;}
function run(){
 $('error').hidden=true;
 const c=config();try{validate(c);}catch(e){error(e.message);return;}
 if(worker)worker.terminate();worker=new Worker('./worker.js');
 setBusy(true);$('status').textContent='Sampling model parameters…';$('progressBar').style.width='0%';
 worker.onmessage=e=>{const m=e.data;if(m.kind==='progress'){$('progressBar').style.width=m.p+'%';$('status').textContent=m.p<80?'Simulating trajectories… '+m.p+'%':'Summarizing distributions… '+m.p+'%';}else if(m.kind==='done'){worker.terminate();worker=null;setBusy(false);showResult(m.result);if(JSON.stringify(config())!==JSON.stringify(c)){markDirty();}else $('status').textContent='Complete · '+c.iterations.toLocaleString()+' trajectories';}else if(m.kind==='error'){worker.terminate();worker=null;setBusy(false);error(m.error);$('status').textContent='Simulation failed';}};
 worker.onerror=e=>{setBusy(false);error(e.message||'Simulation worker failed.');worker?.terminate();worker=null;$('status').textContent='Simulation failed';};worker.postMessage(c);
}
function download(name,content,type){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([content],{type}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);}
$('run').onclick=run;
$('cancel').onclick=()=>{worker?.terminate();worker=null;setBusy(false);$('status').textContent='Canceled';};
$('reset').onclick=()=>{apply(clone(example));$('error').hidden=true;run();};
$('addEvent').onclick=()=>{if(events.length>=50)return error('Maximum 50 events.');const last=events.at(-1);const next=last&&Number.isFinite(last.start+last.duration)?last.start+last.duration+15:0;events.push({name:nextBeverageName(events),start:next,duration:30,volume:5,volumeUnit:'fl_oz',abv:12});renderEvents();updateInputs();markDirty();};
for(const field of [...fields,'food'])$(field).addEventListener('input',()=>{updateInputs();markDirty();});
$('showPaths').onchange=plot;$('showEqual').onchange=plot;
$('csv').onclick=()=>{if(!result)return;const header='elapsed_minutes,median_g_dl,hdi95_lower_g_dl,hdi95_upper_g_dl,q025_g_dl,q975_g_dl,mean_g_dl,sd_g_dl,fraction_negative';download('raptor-bacsim-trajectory.csv',[header,...result.points.map(p=>[p.t,p.median,p.lower,p.upper,p.q025,p.q975,p.mean,p.sd,p.negativeFraction].join(','))].join('\n'),'text/csv');};
$('drawsCsv').onclick=()=>{if(!result)return;const d=result.draws,rows=['iteration,beta_mg_dl_hr,rho,food_auc_ratio'];for(let i=0;i<d.beta.length;i++)rows.push([i+1,d.beta[i],d.rho[i],d.food?.[i]??1].join(','));download('raptor-bacsim-parameter-draws.csv',rows.join('\n'),'text/csv');};
$('saveConfig').onclick=()=>{try{const c=config();validate(c);download('raptor-bacsim-config.json',JSON.stringify({version:VERSION,config:c},null,2),'application/json');}catch(e){error(e.message);}};
$('runConfig').onclick=()=>{if(result)download('raptor-bacsim-run-config.json',JSON.stringify({version:VERSION,config:result.config},null,2),'application/json');};
$('importConfig').onclick=()=>$('file').click();
$('file').onchange=async()=>{try{const file=$('file').files[0];if(!file)return;if(file.size>1000000)throw new Error('Configuration file too large.');const json=JSON.parse(await file.text());const c={...(json.config??json),step:(json.config??json).step??5};validate(c);apply(c);$('error').hidden=true;run();}catch(e){error('Import: '+e.message);}finally{$('file').value='';}};
$('citationText').textContent =
  'Raptor Pharm & Tox, Ltd, Raptor Forensics Division. Raptor BACsim: A Monte Carlo Simulation Tool for Probabilistic Blood Alcohol Concentration Estimation (v1.0.6). Raptor Pharm & Tox, Ltd. '
  + location.origin + location.pathname + ' DOI: ';
const doiLink = document.createElement('a');
doiLink.href = 'https://doi.org/10.5281/zenodo.25767556';
doiLink.textContent = doiLink.href;
doiLink.target = '_blank';
doiLink.rel = 'noopener noreferrer';
$('citationText').appendChild(doiLink);
$('copyCitation').onclick=async()=>{try{await navigator.clipboard.writeText($('citationText').textContent);$('copyCitation').textContent='Copied';setTimeout(()=>$('copyCitation').textContent='Copy citation',1500);}catch{error('Clipboard unavailable. Select and copy the citation text.');}};
apply(clone(example));run();
