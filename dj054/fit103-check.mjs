// node dj054/fit103-check.mjs page.html fit103.json full/parts lite
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const [page,reference,...roots]=process.argv.slice(2);
const html=fs.readFileSync(page,'utf8');
const worker=html.match(/<script id="printQA-worker-source" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const ui=html.match(/<script id="studio-print-ui" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const {inspect}=new Function(worker+';return globalThis.STLAudit')();
const merge=new Function(ui.slice(ui.indexOf('function rings103'),ui.indexOf('const fitWidth='))+';return clearance103')();
const rows=JSON.parse(fs.readFileSync(reference,'utf8'));
let maxDelta=0,maxSector=0,missDelta=0,counts=0,cases=0;
function run(root,key,settings){
 const parts={};
 for(const k of ['front','back','insert']){
  const file=path.join(root,key+'-'+k+'.stl');
  if(!fs.existsSync(file))continue;
  const buf=fs.readFileSync(file);
  const result=inspect(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),
   {wall:{target:3,samples:1,part:k,fit:settings}},()=>{}).summary;
  parts[k]={result};
 }
 assert(parts.front&&parts.back);
 return merge(parts,settings);
}
for(const root of roots){
 const folder=path.basename(root),group=rows.filter(r=>r.folder===folder);
 assert(group.length);
 for(const example of group.filter(r=>r.ratio===.75&&r.z===-20)){
  const key=example.case,dy=example.dy;
  const fit=run(root,key,{dy,width:null,length:null});
  assert.equal(fit.rings.length,9);
  for(const ring of fit.rings){
   const ref=group.find(r=>r.case===key&&r.dy===dy&&r.z===ring.z&&r.ratio===ring.ratio);
   assert.equal(ring.part,ref.part);
   assert.equal(ring.crossings,ref.crossings);
   missDelta+=Math.abs(ring.misses-ref.misses);
   counts+=Math.abs(ring.below20-ref.below20);
   maxDelta=Math.max(maxDelta,Math.abs(ring.distance-ref.distance));
   maxSector=Math.max(maxSector,...ring.sectors.map((s,i)=>Math.abs(s-ref.sectors[i])));
   assert(Math.abs(Math.hypot(...ring.point.map((v,i)=>v-ring.nearest[i]))-ring.distance)<1e-6);
   cases++;
  }
  console.log(folder,key,dy,fit.worst.distance.toFixed(6),'under',fit.below20,'miss',fit.misses);
 }
}
assert.equal(cases,rows.length);
console.log({cases,maxDelta,maxSector,missDelta,counts});
assert(maxDelta<.001&&maxSector<.001);
const large=run(roots[0],'extreme',{dy:0,width:240,length:280});
assert(large.crossings>0);
console.log('Oversize radial crossings:',large.crossings);
