// Test the actual production preflight on reduced, previously exported shells.
import fs from 'node:fs';
import path from 'node:path';
import {inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import './print-intersection.js';import './print-wall.js';import './print-stl.js';import './print-preflight.js';
const [stage,input,output,sample,...rates]=process.argv.slice(2);
const project=path.resolve(stage,'dj054');
const runner=fs.readFileSync(project+'/closed-check.mjs','utf8');
const init=runner.slice(runner.indexOf('const app='),runner.indexOf('function morph('));
const {K,model}=await new Function('project','fs','inflateSync','return (async()=>{'+init+'return {model,K}})()')(project,fs,inflateSync);
const reduce=new Function('audit',fs.readFileSync(new URL('./reduce102.js',import.meta.url),'utf8')+';return reduce102')(model.audit);
function read(key){
 const file=path.join(input,sample+'-'+key+'.stl');
 if(!fs.existsSync(file))return null;
 const bytes=fs.readFileSync(file),v=[],f=[],ids=new Map();
 for(let k=84;k<bytes.length;k+=50)for(let j=k+12;j<k+48;j+=12){
  const h=bytes.toString('hex',j,j+12);
  if(!ids.has(h)){ids.set(h,v.length/3);v.push(bytes.readFloatLE(j),bytes.readFloatLE(j+4),bytes.readFloatLE(j+8))}
  f.push(ids.get(h));
 }
 return {v:Float32Array.from(v),f:Uint32Array.from(f)};
}
const front=read('front'),back=read('back'),insert=read('insert');
for(const rate of rates){
 const dir=path.join(output,rate);
 fs.mkdirSync(dir,{recursive:true});
 const out=reduce(front,back,Number(rate));
 out.insert=insert;
 console.log('target',rate,out.stats);
 const r=await PrintPreflight.run(K,out,async (g,key)=>{
  const bytes=model.binary(g);
  fs.writeFileSync(path.join(dir,sample+'-'+key+'.stl'),bytes);
  return STLAudit.inspect(bytes.buffer,{wall:{target:3,samples:8000,selfCheck:true,part:key}}).summary;
 });
 fs.writeFileSync(path.join(dir,sample+'.json'),JSON.stringify({stats:out.stats,...r}));
 console.log(rate,r.blocked,r.assembly.pairs.map(p=>p.volume),Object.values(r.parts).map(({result:t})=>[t.triangles,t.selfIntersection.potentialPairs,t.wall.belowTarget,t.wall.accepted,t.wall.median]));
 assert(!r.blocked);
}
