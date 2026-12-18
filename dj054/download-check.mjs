import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
import {Worker as NodeWorker} from 'node:worker_threads';
import {createRequire} from 'node:module';
const html=fs.readFileSync(new URL('../V9.2-Preview.html',import.meta.url),'utf8'),source=html.match(/<script id="printQA-worker-source" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const elems=new Map();
class El{constructor(){this.hidden=false;this.checked=false;this.disabled=false;this.textContent='';this.children=[]}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}querySelectorAll(){return ['run4','get4','printQA-ack','printQA-report','exit4'].map($)}}
function $(id){if(!elems.has(id))elems.set(id,new El());return elems.get(id)}
$('printQA-worker-source').textContent=source;
const urls=new Map();let urlId=0;
const URLMock={createObjectURL(b){const id='blob:qa-'+(++urlId);urls.set(id,b);return id},revokeObjectURL(id){urls.delete(id)}};
class WorkerMock{
 constructor(url){this.url=url;this.dead=false}
 async postMessage(data){
  const code=await urls.get(this.url).text();if(this.dead)return;
  this.worker=new NodeWorker("const {parentPort}=require('node:worker_threads');global.self={postMessage:m=>parentPort.postMessage(m)};"+code+";parentPort.on('message',data=>self.onmessage({data}));",{eval:true});
  this.worker.on('message',m=>this.onmessage?.({data:m}));this.worker.on('error',e=>this.onerror?.(e));this.worker.postMessage(data,[data.bytes]);
 }
 terminate(){this.dead=true;this.worker?.terminate()}
}

// Use actual built HTML code, original embedded THREE, fflate and Manifold.
// Only DOM, file saving, renderer updates and Worker transport are simulated.
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const lib=i=>{const module={exports:{}};new Function('module','exports','require',scripts[i])(module,module.exports,createRequire(import.meta.url));return module.exports};
const THREE=lib(1),fflate=lib(2),app=scripts[4].replace('const solidBytes=()=>document.getElementById("studio-wasm").textContent;', 'const solidBytes="'+scripts[9]+'";').replace('atob(solidBytes())','atob(solidBytes)'),D=JSON.parse(scripts[3].trim().slice('const D='.length,-1));
const section=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i+1);assert(i>=0&&j>i);return app.slice(i,j)};
const code=[section('const dec=','const scene='),section('const clamp=','// Highlight only contact lands'),section('function audit(g)','let state='),section('const variants=','// Section a selected tooth'),section('const ManifoldLoader=','let kernel4='),'let kernel4=null;const J=JSON.stringify;',section('function fullFiles04','async function build04'),'return {headBuild,solidKernel04,clean,empty,binary,fullFiles04}'].join('\n');
const model=new Function('D','fflate','THREE',code)(D,fflate,THREE);
const files=new Map();
const ctx={...model,$,document:{createElement:()=>new El()},Blob,URL:URLMock,Worker:WorkerMock,setTimeout,clearTimeout,working4:false,zip4:null,clear4(){ctx.zip4=null;$('get4').hidden=true},see4(){},state:model.empty(),updateMesh(){},download:(name,data)=>files.set(name,data)};
vm.runInNewContext(scripts[7]+'\n'+scripts[8],ctx);
$('printQA-chin').checked=true;$('printQA-smooth').checked=true;$('printQA-nose').checked=true;
await $('run4').onclick();
console.log($('msg4').textContent);
$('printQA-report').onclick();
const report=JSON.parse(files.get('DJ054-print-qa.json'));
assert.equal(report.version,9);
assert.equal(report.build,'9.2');
assert(report.results.chin.moved>0&&report.results.chin.maxShift<=3.1);
const nose=report.results.nose;
assert(nose.maxShift>0&&nose.maxShift<=.90);
assert(nose.before.min<3&&nose.after.min>=3&&nose.after.below===0);
assert(report.results.smoothing.quads>0&&report.results.smoothing.maxOffset<=.55);
assert.equal(report.status,'review-required',report.error);
assert.deepEqual(report.results.grooveSegments,[96,100]);
assert.equal($('get4').hidden,true);
$('printQA-ack').checked=true;$('printQA-ack').onchange();
assert.equal($('get4').hidden,false);
for(const b of $('printQA-exports').children)b.onclick();
$('get4').onclick();
const zip=fflate.unzipSync(files.get('DJ054-fit.zip'));
for(const key of ['front','back']){
 const wall=report.results.parts[key].result.wall;
 const regions=Object.values(wall.regions);
 assert.equal(regions.reduce((n,r)=>n+r.accepted,0),wall.accepted);
 assert.equal(regions.reduce((n,r)=>n+r.below,0),wall.belowTarget);
 assert.equal(regions.reduce((n,r)=>n+r.shared,0),wall.thinSharedVertex);
 assert(regions.every(r=>r.accepted>0));
 console.log(key,JSON.stringify(wall.regions));
 assert(wall.thinSharedVertex>0&&wall.thinSharedVertex<wall.belowTarget);
 assert.equal(wall.thinSamples[0].sharedVertex,true);
 console.log(key,'sharedVertex',wall.thinSharedVertex,'of',wall.belowTarget);
 const bytes=files.get('DJ054-'+key+'.stl');
 assert.deepEqual(bytes,zip[key+'.stl']);
 assert.equal(bytes.length,84+50*report.results.parts[key].result.triangles);
 if(process.env.QA_COMPARE)assert(Buffer.from(bytes).equals(fs.readFileSync(process.env.QA_COMPARE+'/'+key+'.stl')));
 console.log('PASS',key,bytes.length);
}
assert(!zip['insert.stl']);

$('printQA-nose').checked=false;$('printQA-nose').onchange();
assert($('get4').hidden&&$('printQA-report').hidden&&$('printQA-exports').hidden);
assert(!$('printQA-ack').checked);

// Exercise the opt-in path from the built page, including stale export invalidation.
if(process.env.QA_INSERT==='1'){
 ctx.state.index=4;ctx.state.oral=4;ctx.state.mouth=[34,96,46,0,66,16,30];
 $('printQA-nose').checked=true;$('printQA-insert').checked=true;
 $('printQA-insert').onchange();await $('run4').onclick();$('printQA-report').onclick();
 const check=JSON.parse(files.get('DJ054-print-qa.json'));
 assert.equal(check.status,'review-required',check.error);
 assert(check.settings.insertBack&&check.results.insertBack.moved>0);
 assert(check.results.insertBack.maxShift<=.60001);
 assert($('printQA-exports').hidden);
 $('printQA-ack').checked=true;$('printQA-ack').onchange();
 for(const button of $('printQA-exports').children)button.onclick();
 $('get4').onclick();
 const assembled=fflate.unzipSync(files.get('DJ054-fit.zip'));
 const insert=files.get('DJ054-insert.stl');
 assert.deepEqual(insert,assembled['insert.stl']);
 if(process.env.QA_REFERENCE)assert(Buffer.from(insert).equals(fs.readFileSync(process.env.QA_REFERENCE)));
 $('printQA-insert').checked=false;$('printQA-insert').onchange();
 assert($('printQA-exports').hidden&&$('get4').hidden&&$('printQA-report').hidden&&!$('printQA-ack').checked);
 console.log('PASS V9.2 optional insert: report, gate, actual STL, ZIP and reset');
}
