import {run} from './model.mjs';
self.onmessage=e=>{
 try{const result=run(e.data,p=>self.postMessage({kind:'progress',p}));self.postMessage({kind:'done',result});}
 catch(err){self.postMessage({kind:'error',error:err.message});}
};
