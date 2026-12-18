import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
import {Worker as NodeWorker} from 'node:worker_threads';
import './print-preflight.js';
const html=fs.readFileSync(new URL('../V9.2-Preview.html',import.meta.url),'utf8'),source=html.match(/<script id="printQA-worker-source" type="text\/plain">([\s\S]*?)<\/script>/)[1],ui=fs.readFileSync(new URL('print-qa-ui.js',import.meta.url),'utf8');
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
const tetra={v:new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1]),f:new Uint32Array([0,2,1,0,1,3,0,3,2,1,2,3])};
function binary(g){const b=new ArrayBuffer(84+50*g.f.length/3),d=new DataView(b);d.setUint32(80,g.f.length/3,true);for(let i=0;i<g.f.length;i++)for(let k=0;k<3;k++)d.setFloat32(84+Math.floor(i/3)*50+12+(i%3*3+k)*4,g.v[3*g.f[i]+k],true);return new Uint8Array(b)}
let nose=null;let blocked=false,fail=false,packCount=0,warning=true,insert=false;const downloaded=[];
const api={LABELS:PrintPreflight.LABELS,async run(K,out,analyze,progress){const s=await analyze(out.front,'front',progress);assert.equal(s.triangles,4);assert.equal(s.wall.requested,8000);assert.equal(s.selfIntersection.complete,true);return {parts:{front:{...PrintPreflight.classify(s,'front'),blocked,result:s}},assembly:{ok:!blocked,pairs:[{a:'front',b:'back',ok:!blocked,volume:blocked?1:0}]},blocked,warning}}};
const context={$,document:{createElement:()=>new El()},PrintPreflight:api,Blob,URL:URLMock,Worker:WorkerMock,setTimeout,clearTimeout,working4:false,zip4:null,clear4(){context.zip4=null;$('get4').hidden=true},see4(){},solidKernel04:async()=>({}),clean:s=>s,state:{},updateMesh(){},headBuild(){if(fail)throw Error('原工程严格审计失败');return {nose,log:[['浅嘴线 96'],['浅嘴线 100']],front:tetra,back:tetra,...(insert?{insert:tetra}:{})}},binary,download(name,data){downloaded.push({name,data})},fullFiles04(){packCount++;return new Uint8Array([1,2,3])}};
vm.runInNewContext(ui,context);
$('whole').open=true;
let verdicts=0;
$('msg4').scrollIntoView=options=>{
 assert.equal(options.block,'start');
 assert(!$('printQA').hidden);
 assert(!context.working4);
 verdicts++;
};
$('run4').disabled=true;
await $('run4').onclick();
assert.equal(verdicts,0);
$('run4').disabled=false;

await $('run4').onclick();
assert.equal(verdicts,1);
assert.equal(packCount,0,'no ZIP generated until requested');
assert.equal($('get4').hidden,true);assert.equal($('printQA-exports').hidden,true);assert.equal($('printQA-ack-row').hidden,false);
assert.equal($('printQA-report').hidden,false);$('printQA-report').onclick();
assert.equal(JSON.parse(downloaded.at(-1).data).status,'review-required');assert.deepEqual(JSON.parse(downloaded.at(-1).data).results.grooveSegments,[96,100]);
assert.equal($('printQA-exports').children.length,2);
$('printQA-exports').children[0].onclick();assert.equal(downloaded.length,1,'blocked before acknowledgement');
$('printQA-ack').checked=true;$('printQA-ack').onchange();assert.equal($('get4').hidden,false);assert.equal($('printQA-exports').hidden,false);
$('printQA-exports').children[0].onclick();assert.equal(downloaded.at(-1).name,'DJ054-front.stl');assert.deepEqual(downloaded.at(-1).data,binary(tetra));
assert.equal(packCount,0);$('get4').onclick();assert.equal(packCount,1);assert.equal(downloaded.at(-1).name,'DJ054-fit.zip');
$('get4').onclick();assert.equal(packCount,1,'lazy ZIP reused');
$('printQA-ack').checked=false;$('printQA-ack').onchange();assert.equal($('get4').hidden,true);
context.see4();assert.equal($('printQA').hidden,true);assert.equal($('printQA-ack').checked,false);assert.equal($('printQA-report').hidden,true);
insert=true;warning=false;await $('run4').onclick();assert.equal($('printQA-exports').children.length,3);assert.equal($('printQA-exports').hidden,false);$('printQA-exports').children[2].onclick();assert.equal(downloaded.at(-1).name,'DJ054-insert.stl');
$('printQA-smooth').onchange();
assert($('get4').hidden&&$('printQA-report').hidden);
nose={before:{min:2.5,below:100},after:{min:2.9,below:1},maxShift:.8,samples:1800};
await $('run4').onclick();
assert($('get4').hidden&&!$('printQA-ack-row').hidden);
$('printQA-report').onclick();
assert.equal(JSON.parse(downloaded.at(-1).data).status,'review-required');
nose=null;
blocked=true;await $('run4').onclick();assert.equal(packCount,1);assert.equal($('get4').hidden,true);assert.equal($('printQA-exports').hidden,true);$('printQA-report').onclick();assert.equal(JSON.parse(downloaded.at(-1).data).status,'blocked');
fail=true;await $('run4').onclick();assert.match($('msg4').textContent,/严格审计失败/);assert.equal(packCount,1);$('printQA-report').onclick();assert.equal(JSON.parse(downloaded.at(-1).data).status,'incomplete');
assert.equal(verdicts,5);
console.log('PASS actual embedded QA worker, direct STL bytes, warning/block gates, lazy ZIP, error report, reset, optional insert (simulated DOM)');
