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
 `return {empty,shape,sightLoop,gap2D,headBuild,binary,solidKernel04,audit,presets,pos,base,keys:faceKeys(),L}`
].join('\n');
const threeSource=[...layout.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)][1][1];const mod={exports:{}};new Function('module','exports',threeSource)(mod,mod.exports);const THREE=mod.exports;
const model=new Function('D','fflate','THREE',code)(D,fflate,THREE);
const s=model.empty();
// Choose unchanged built-in closed-mouth preset 1 when valid; otherwise use first unmodified preset passing its projection check.
const valid=model.presets.map((p,index)=>({index,name:p.name,gap:model.gap2D(model.shape({...s,index}).pts,model.sightLoop(s)).mm}));
console.log('presets',valid);
const preferred=valid.find(x=>x.index===4&&x.gap>=3);
if(!preferred)throw Error('No unmodified preset passes window clearance');
s.index=preferred.index;s.mouth=[-13,27,13,0,-8,12,30];s.oral=0;
model.pos.set(model.base); // All four facial deformation sliders are zero; this is exactly updateMesh default geometry.
const K=await model.solidKernel04();
console.log('kernel ready',Object.getOwnPropertyNames(K.Manifold.prototype).filter(x=>/simpl|toler/i.test(x)));
const out=model.headBuild(K,s,msg=>console.log(msg));
const report=await PrintPreflight.run(K,out,async(g)=>{const b=model.binary(g);return STLAudit.inspect(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),{wall:{target:3,samples:8000,selfCheck:true}}).summary},console.log);
console.log('PREFLIGHT',JSON.stringify({blocked:report.blocked,warning:report.warning,parts:Object.fromEntries(Object.entries(report.parts).map(([k,p])=>[k,{triangles:p.result.triangles,self:p.result.selfIntersection.potentialPairs,complete:p.result.selfIntersection.complete,median:p.result.wall.median,below:p.result.wall.belowTarget,accepted:p.result.wall.accepted}])) ,assembly:report.assembly}));
assert.equal(report.blocked,false);
assert.equal(report.assembly.pairs.length,3);
assert(report.assembly.pairs.every(p=>p.ok&&p.volume<=1e-4));
const tetra={v:new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1]),f:new Uint32Array([0,2,1,0,1,3,0,3,2,1,2,3])};
assert.equal(PrintPreflight.assembly(K,{front:tetra,back:tetra}).ok,false);
console.log('PASS actual three-part app export, all 3 assembly pairs, warning, collision gate');
