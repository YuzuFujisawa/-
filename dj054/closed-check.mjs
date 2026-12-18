import './print-intersection.js';import './print-wall.js';import './print-stl.js';import './print-preflight.js';import assert from 'node:assert/strict';
import fs from 'node:fs';
import {inflateSync} from 'node:zlib';
import path from 'node:path';
const project=path.dirname((await import('node:url')).fileURLToPath(import.meta.url));
const app=fs.readFileSync(project+'/app.js','utf8'),layout=fs.readFileSync(project+'/layout.html.in','utf8');
const start=layout.indexOf('const D={"nv"')+8,end=layout.indexOf(';\n</script>',start);
const D=JSON.parse(layout.slice(start,end));
const fflate={unzlibSync:b=>inflateSync(b)};
const section=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i+1);if(i<0||j<0)throw Error(a+' missing');return app.slice(i,j)};
const headSource=section('const ManifoldLoader=','let kernel4=');
const code=[
 section('const dec=','const scene='),
 section('const clamp=','// Highlight only contact lands'),
 section('function audit(g)','let state='),
 section('const variants=','// Section a selected tooth'),
 headSource,
 'let kernel4=null;',
 section('async function solidKernel04','async function build04'),
 `return {refineFace04,nv,empty,shape,sightLoop,gap2D,headBuild,binary,solidKernel04,audit,presets,pos,base,keys:faceKeys(),L}`
].join('\n');
const threeSource=[...layout.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)][1][1];const mod={exports:{}};new Function('module','exports',threeSource)(mod,mod.exports);const THREE=mod.exports;
const model=new Function('D','fflate','THREE',code)(D,fflate,THREE);

const K=await model.solidKernel04();
function morph(face){
 model.pos.set(model.base);
 for(let j=0;j<4;j++)for(let i=0;i<model.L;i++)model.pos[i]+=face[j]*.00001*model.keys[j*model.L+i];
}
for(const face of [[-100,-100,-100,-100],[100,100,100,100],[100,-100,100,-100],[-100,100,-100,100]]){
 const s=model.empty();s.face=face;morph(face);
 const source=model.pos.slice(0,3*model.nv),refined=model.refineFace04(source,s);
 assert.deepEqual(new Float32Array(refined.v.slice(0,source.length)),source);
 assert(refined.stats.quads>0&&refined.stats.maxOffset<=.55);
 model.audit({v:new Float32Array(refined.v),f:new Uint32Array(refined.f)});
}
const run=process.argv.slice(2);let failed=0;
for(const id of run.length?run:['1','3','2','4','5','6','smile','open']){
 const opening=['open','flat','fangs'].includes(id);
 const s=model.empty();s.index=opening?4:['smile','custom','original','v4','raw','extreme'].includes(id)?0:Number(id)-1;
 if(id==='smile')s.mouth=[15,0,68,0,20,12,30];
 if(id==='open')s.mouth=[-13,27,13,0,-8,12,30];
 if(id==='flat'||id==='fangs'){s.mouth=[34,96,46,0,66,16,30];s.oral=id==='flat'?4:3;}
 if(id==='extreme')s.face=[-100,-100,-100,-100];
 if(id==='custom')s.face=[16,32,-46,-92];
 morph(s.face);
 const before=model.pos.slice();
 try {
  const gap=model.gap2D(model.shape(s).pts,model.sightLoop(s)).mm;
  assert(gap>=3);
  const smooth=!['original','raw'].includes(id),reinforce=!['original','v4'].includes(id);
  const extra=process.env.QA_INSERT==='1';
  const out=model.headBuild(K,s,()=>{},smooth,reinforce,reinforce,extra);
  if(extra&&opening){
   assert(out.insertStats?.moved>0&&out.insertStats.maxShift<=.60001);
   console.log(id,'insertBack',JSON.stringify(out.insertStats));
  }else assert.equal(out.insertStats,null);
  if(reinforce){
   const {moved,maxShift,limit,samples,before,after}=out.nose;
   assert(moved>0&&maxShift<=limit&&samples>1000);
   assert(after.min>before.min&&after.below<before.below);
   if(['1','flat','fangs','extreme'].includes(id))assert.equal(after.below,0);
   if(['flat','fangs','extreme'].includes(id)){
    assert(out.nose.initial.below>0&&after.min>=3);
    assert(out.nose.initial.min<after.min);
   }
   console.log(id,JSON.stringify(out.nose));
  }else assert.equal(out.nose,null);
  assert.deepEqual(model.pos,before);
  if(id==='extreme'){assert(out.eyeWeld?.shift<=.00001);console.log('eyeWeld',out.eyeWeld)}else assert.equal(out.eyeWeld,null);
  if(id==='open'){
   assert(out.socketWeld?.shift>0&&out.socketWeld.shift<=.000005);
   console.log('socket weld',out.socketWeld.shift);
  }
  if(reinforce)assert(out.chin?.maxShift>0&&out.chin.maxShift<=3.1);
  else assert.equal(out.chin,null);
  if(!smooth)assert.equal(out.smoothing,null);
  else assert(out.smoothing.quads>0&&out.smoothing.maxOffset<=.55);
  console.log(id,out.log.filter(x=>x[0].startsWith("浅嘴线")).map(x=>x[0]));
  const attempts=out.log.filter(row=>row[0].startsWith('浅嘴线 '));
  if(opening)assert.equal(attempts.length,0);
  if(id==='smile')assert.equal(attempts.length,1);
  if(id==='1'||id==='3')assert(attempts.length>1&&attempts.length<=4);
  const report=await PrintPreflight.run(K,out,async(g,key)=>{
   model.audit(g);const b=model.binary(g);assert.equal(b.length,84+50*g.f.length/3);
   if(process.env.QA_V4 && id==='v4')assert(Buffer.from(b).equals(fs.readFileSync(path.join(process.env.QA_V4,key+'.stl'))));
   if(process.env.QA_PARTS)fs.writeFileSync(path.join(process.env.QA_PARTS,id+'-'+key+'.stl'),b);
   if(process.env.QA_ORIGINAL && id==='original')assert(Buffer.from(b).equals(fs.readFileSync(path.join(process.env.QA_ORIGINAL,key+'.stl'))));
   if(process.env.QA_OUT && id==='1')fs.writeFileSync(path.join(process.env.QA_OUT,key+'.stl'),b);
   return STLAudit.inspect(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),{wall:{target:3,samples:8000,selfCheck:true,part:key,loops:out.qaLoops}}).summary;
  });
  for(const [key,p] of Object.entries(report.parts)){
   if(key==='insert')continue;
   const w=p.result.wall,regions=Object.values(w.regions);
   assert.equal(regions.reduce((sum,r)=>sum+r.accepted,0),w.accepted);
   assert.equal(regions.reduce((sum,r)=>sum+r.below,0),w.belowTarget);
   assert.equal(regions.reduce((sum,r)=>sum+r.shared,0),w.thinSharedVertex);
   console.log(id,key,JSON.stringify(w.regions));
  }
  const rows=Object.entries(report.parts).map(([k,p])=>[k,p.result.triangles,p.result.selfIntersection.potentialPairs,p.result.wall.median,p.result.wall.belowTarget,p.result.wall.accepted]);
  console.log(JSON.stringify({id,gap,rows,overlap:report.assembly.pairs.map(p=>p.volume),blocked:report.blocked,warning:report.warning}));
  assert.equal(report.blocked,false);assert.equal(report.assembly.pairs.length,opening?3:1);
 } catch(e){console.log('FAIL',id,e.message);failed++}
}
assert.equal(failed,0);
