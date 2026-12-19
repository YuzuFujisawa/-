// Check the multi-position worker against independently measured Blender rings.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const [ref,root]=process.argv.slice(2);
const rows=JSON.parse(fs.readFileSync(ref,'utf8')).filter(r=>r.folder===path.basename(root));
const html=fs.readFileSync(new URL('../V10.5-Preview.html',import.meta.url),'utf8');
const source=html.match(/<script id="printQA-worker-source" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const {inspect,compare}=new Function(source+';return {inspect:STLAudit.inspect,compare:compare105}')();
function run(name,settings){
 const parts={};
 for(const part of ['front','back']){
  const bytes=fs.readFileSync(path.join(root,name+'-'+part+'.stl'));
  const wall={part,samples:1,target:3,fit:{compare105:true,...settings}};
  parts[part]={result:inspect(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),{wall}).summary};
 }
 const result=compare(parts,settings);
 assert(!JSON.stringify(parts).includes('positions105'));
 return result;
}
for(const name of ['1','extreme']){
 const positions=new Map();
 for(const dy of [-10,10]){
  const f=run(name,{dy,width:null,length:null,lining:12.5});
  assert.equal(f.offsetY,dy);
  assert.equal(f.positions.length,4);
  for(const p of f.positions){
   const group=rows.filter(r=>r.case===name&&r.dy===p.offsetY);
   assert.equal(group.length,9);
   assert(Math.abs(Math.min(...group.map(r=>r.distance))-p.minimum)<.001);
   for(const k of ['below20','crossings','misses'])assert.equal(p[k],group.reduce((s,x)=>s+x[k],0));
   assert.equal(p.afterLining,p.minimum-12.5);
   if(positions.has(p.offsetY))assert.deepEqual(positions.get(p.offsetY),p);
   positions.set(p.offsetY,p);
  }
 }
 console.log(name,[...positions].map(([k,p])=>[k,p.minimum,p.afterLining]));
}
const x=run('extreme',{width:240,length:280,dy:0,lining:5});
assert(x.positions.every(p=>p.crossings&&p.minimum===null&&p.afterLining===null));
console.log('PASS invalid clearance hidden for oversized sections');
