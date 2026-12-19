// Compare actual STL reports before/after. Cases use eye 1, port spacing 60.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const [parts,w8,dest]=process.argv.slice(2);
function inspect(ver){
 const text=fs.readFileSync(new URL('../V'+ver+'-Preview.html',import.meta.url),'utf8');
 const source=text.match(/<script id="printQA-worker-source" type="text\/plain">([\s\S]*?)<\/script>/)[1];
 return new Function(source+';return STLAudit.inspect')();
}
const prior=inspect('10.4'),current=inspect('10.5'),results=[];
const loop=k=>JSON.parse(fs.readFileSync(path.join(parts,'60-0-'+k+'.json'),'utf8'));
const loops={eye:loop('eye'),port:loop('loop')};
for(const [root,id] of [[parts,'1'],[parts,'extreme'],[parts,'v4'],[w8,'extreme']]){
 for(const part of ['front','back']){
  const key=id+'-'+part+'.stl',file=path.join(root,key),bytes=fs.readFileSync(file);
  const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  const run=fn=>fn(data,{wall:{target:3,samples:8000,part,loops}}).summary.wall;
  const a=run(prior),b=run(current);
  for(const k of ['accepted','belowTarget','rejected','nearTarget','minimumSample','median','thinSharedVertex'])
   assert.equal(a[k],b[k],k);
  assert.deepEqual(b.thinSamples.map(t=>[t.sourceFace,t.targetFace,t.distance]),
                   a.thinSamples.map(t=>[t.sourceFace,t.targetFace,t.distance]));
  const {totals:t,regions}=b.review;
  assert.equal(t.opposing+t.oblique,b.belowTarget);
  assert.equal(t.shared,b.thinSharedVertex);
  assert.equal(t.opposing,Object.values(b.regions).reduce((s,r)=>s+r.opposing,0));
  assert(t.paired<=t.reverseLow&&t.paired<=t.opposing);
  for(const [name,r] of Object.entries(regions))assert.equal(b.regions[name].below,r.opposing+r.oblique);
  assert.equal(b.review.sections.length,Object.keys(regions).length);
  for(const section of b.review.sections){
   const {distance,segments}=section;
   for(const x of [-distance/2,distance/2]){
    const error=Math.min(...segments.map(([a,b,c,d])=>{
     const u=c-a,v=d-b;
     const k=Math.min(1,Math.max(0,((x-a)*u-b*v)/(u*u+v*v||1)));
     return Math.hypot(a+k*u-x,b+k*v);
    }));
    assert(error<.00002,key+' '+section.region+' endpoint error '+error);
   }
  }
  if(part==='front'){
   assert(b.regions['颈口附近'].below>0);
   if(id==='v4'){
    assert(t.paired>150);
    assert.equal(b.review.sections[0].region,'下巴附近');
   }
   else assert.equal(t.paired,0);
  }
  const name=path.basename(root)+'/'+key;
  console.log(name,JSON.stringify(t),Object.fromEntries(Object.entries(b.regions).map(([k,r])=>[k,r.below])));
  results.push({name,regions:b.regions,review:b.review,below:b.belowTarget,samples:b.thinSamples});
 }
}
fs.writeFileSync(dest,JSON.stringify(results,null,1));
