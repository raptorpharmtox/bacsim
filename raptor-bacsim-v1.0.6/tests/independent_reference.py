# Independent statistical cross-check. No Python runtime needed by the site.
import json, subprocess
import numpy as np
from scipy.stats import gamma
rng=np.random.default_rng(530727)
n=100000
rho=(rng.normal(2.447-.09516*40+.1074*175+.3362*80,3.78,n)/80)/(rng.normal(78.18,1.09,n)*1.055/100)
beta=rng.gamma(14.44,1/.76,n)
js=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {run,example} from './src/model.mjs'; const r=run({...example,iterations:50000});console.log(JSON.stringify({p:r.points,params:r.parameters}));"""],text=True))
assert abs(js['params']['beta']['mean']-19)<.12
assert abs(js['params']['beta']['sd']-5)<.12
assert abs(js['params']['beta']['median']-gamma.ppf(.5,14.44,scale=1/.76))<.12
assert abs(js['params']['rho']['median']-np.median(rho))<.003
events=[(0,30,12*29.5735*.05*.789),(45,75,5*29.5735*.12*.789),(105,135,12*29.5735*.05*.789)]
for p in js['p']:
 t=p['t']
 mass=sum(g*max(0,min(1,(t-start)/(end-start))) for start,end,g in events)
 C=mass/(80*rho)-.01*beta*t/60
 ref=np.median(C/10)
 if t in [0,30,45,75,105,135,480]: print(f'{t:3g} minutes: independent median {ref:.6f}, JS {p["median"]:.6f}')
 assert abs(ref-p['median'])<.001
print('PASS: independent SciPy/NumPy endpoint reference comparison')
