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
 `return {portGap,portOffset,portTool,portRanges,clean,refineFace04,nv,empty,shape,sightLoop,gap2D,headBuild,binary,solidKernel04,audit,presets,pos,base,keys:faceKeys(),L}`
].join('\n');
const threeSource=[...layout.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)][1][1];const mod={exports:{}};new Function('module','exports',threeSource)(mod,mod.exports);const THREE=mod.exports;
const model=new Function('D','fflate','THREE',code)(D,fflate,THREE);



// Shape and legacy draft regression checks.
const initial=model.empty();assert.deepEqual(initial.port,[60,23.5,27,7,11]);
assert.equal(initial.portStyle,'B');
const old={...initial,port:[78.8,23.5,25.2,4.68,5.2],face:[16,32,-46,-92],index:4,oral:4,dent:[1,2,3,4,5,6]};delete old.portStyle;
for(const legacy of [old,{...old,portStyle:'legacy'}]){
 const migrated=model.clean(legacy);assert.equal(migrated.portStyle,'B');assert.deepEqual(migrated.port,initial.port);
 for(const key of ['face','index','oral','dent','styles','mouth'])assert.deepEqual(migrated[key],legacy[key]);
 assert.deepEqual(model.sightLoop(migrated),model.sightLoop(initial));
 assert.deepEqual(model.clean(migrated),migrated);
}
const existing={...initial,port:[75,22,26,6,9]};
assert.deepEqual(model.clean(existing),existing);
assert.deepEqual(model.clean(initial),initial);
assert.deepEqual(model.clean({...initial,port:[100,23.5,27,7,11]}).port,[80,23.5,27,7,11]);
assert.deepEqual(model.clean({...initial,port:[30,23.5,27,7,11]}).port,[50,23.5,27,7,11]);
console.log('PASS old ellipse migration, non-window data unchanged, existing B values retained, bounds and idempotence');
for (let i=0;i<6;i++)for(let d of [50,60,80]){
 const s=model.empty();s.index=i;s.port[0]=d;
 const p=model.sightLoop(s),x=p.map(a=>a[0]);
 assert(Math.abs((Math.min(...x)+Math.max(...x))-d)<1e-10);
 assert(model.portGap(s).mm>=3);
 // B footprint must stay fixed across eye presets.
 assert.deepEqual(p,model.sightLoop({...s,index:0}));
}
const s0=model.empty();s0.port[4]=0;
let loop=model.sightLoop(s0),xs=loop.map(p=>p[0]),ts=loop.map(p=>p[1]);
assert(Math.abs(Math.max(...xs)-Math.min(...xs)-27)<1e-10);
assert(Math.abs(Math.max(...ts)-Math.min(...ts)-7)<1e-10);
assert.equal(loop[0][1],loop[1][1]);

const K=await model.solidKernel04();
const d=+process.argv[2]||60;
const i=+process.argv[3]||0;
const face=process.argv[4]==='extreme'?[-100,-100,-100,-100]:[0,0,0,0];
const s=model.empty();s.index=i;s.port[0]=d;s.face=face;
if(process.argv[4]==='legacy'){Object.assign(s,model.clean({...initial,portStyle:'legacy',port:old.port}));}
if(process.argv[4]==='flat'){s.mouth=[34,96,46,0,66,16,30];s.oral=4}
model.pos.set(model.base);for(let j=0;j<4;j++)for(let a=0;a<model.L;a++)model.pos[a]+=face[j]*.00001*model.keys[j*model.L+a];
console.log('gap',model.portGap(s).mm);
const lower=process.env.QA_V9!=='1';
const out=model.headBuild(K,s,console.log,true,true,lower);
if(i===5&&process.argv[4]==='extreme'){
 assert(out.eyeWeld?.sliver&&out.eyeWeld.shift>0&&out.eyeWeld.shift<=.000006);
 assert.deepEqual(out.qaLoops.eye,model.shape(s).pts);
 console.log('eye sliver weld',out.eyeWeld);
}
if(lower)assert(out.chin.moved>0&&out.chin.maxShift<=3.1);
else assert.equal(out.chin,null);
console.log('chin',JSON.stringify(out.chin));
console.log('nose',JSON.stringify(out.nose));
console.log('windows',out.log.filter(x=>x[0].includes('视窗')));
const prefix=process.argv.slice(2).join('-');
if(process.env.QA_PARTS)fs.writeFileSync(path.join(process.env.QA_PARTS,prefix+'-eye.json'),JSON.stringify(out.qaLoops.eye));
if(process.env.QA_PARTS)fs.writeFileSync(path.join(process.env.QA_PARTS,prefix+'-loop.json'),JSON.stringify(model.sightLoop(s)));
const report=await PrintPreflight.run(K,out,async(g,key)=>{
 model.audit(g);const b=model.binary(g);if(process.env.QA_PARTS)fs.writeFileSync(path.join(process.env.QA_PARTS,prefix+'-'+key+'.stl'),b);
 return STLAudit.inspect(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),{wall:{target:3,samples:8000,selfCheck:true,part:key,loops:out.qaLoops}}).summary;
});
for(const [key,p] of Object.entries(report.parts)){
 if(key==='insert')continue;
 const w=p.result.wall,r=Object.values(w.regions);
 assert.equal(r.reduce((n,x)=>n+x.accepted,0),w.accepted);
 assert.equal(r.reduce((n,x)=>n+x.below,0),w.belowTarget);
 assert.equal(r.reduce((n,x)=>n+x.shared,0),w.thinSharedVertex);
 console.log('regions',key,JSON.stringify(w.regions));
}
console.log(JSON.stringify({parts:Object.fromEntries(Object.entries(report.parts).map(([k,p])=>[k,{triangles:p.result.triangles,self:p.result.selfIntersection.potentialPairs,below:p.result.wall.belowTarget,accepted:p.result.wall.accepted,median:p.result.wall.median}])),blocked:report.blocked,warning:report.warning,pairs:report.assembly.pairs}));
assert(!report.blocked);
assert.equal(out.log.filter(x=>x[0]==='视窗').length,2);
assert.equal(out.log.filter(x=>x[0]==='视窗')[1][2],4);
assert(report.assembly.pairs.every(p=>p.ok&&p.volume<=1e-4));
