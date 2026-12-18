import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {performance} from 'node:perf_hooks';
const read=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8');
const html=read('../V9.2-Preview.html'),app=read('app.js');
const src=id=>html.match(new RegExp('<script id="'+id+'"(?: type="text/plain")?>([\\s\\S]*?)</script>'))?.[1];
const lib=id=>{const mod={exports:{}};new Function('module','exports',src(id))(mod,mod.exports);return mod.exports};
const THREE=lib('studio-three'),fflate=lib('studio-compress'),D=JSON.parse(src('studio-model-data').trim().slice('const D='.length,-1));
assert.equal(src('studio-wasm'),app.match(/const solidBytes="([^"]+)";/)[1]);
const seen=[];
class Renderer{constructor(){this.debug={}}setPixelRatio(){}}
const T={...THREE,WebGLRenderer:Renderer};
const fakeCanvas={addEventListener(){}},vp={clientWidth:390,clientHeight:560};
const section=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+1));
const init=section('const $=','scene.add(cam)').replace('const dec=(s,t)=>{','const dec=(s,t)=>{seen.push(s);');
const morph=section('function updateMesh(s)','function draw(){');
const run=new Function('THREE','fflate','D','document','seen','matchMedia','devicePixelRatio',init+'\nlet split=false,lastMesh="";'+morph+'\nreturn {pos,base,body,head,face,rear,updateMesh,faceKeys,setSplit:x=>split=x,dec}');
const started=performance.now(),model=run(T,fflate,D,{getElementById:id=>id==='cv'?fakeCanvas:vp},seen,()=>({matches:true}),3);
model.updateMesh({face:[0,0,0,0]});
const bootMs=performance.now()-started;
assert.deepEqual(seen,['q','t','p']);
assert.equal(model.head.geometry.index.count,model.body.length);
assert.deepEqual(Uint32Array.from(model.head.geometry.index.array),model.body);
assert.equal(model.face.geometry.index.count,0);
assert.equal(model.rear.geometry.index.count,0);
assert.deepEqual(model.pos,model.base);
const sliders=[16,32,-46,-92];
model.updateMesh({face:sliders});
assert.deepEqual(seen,['q','t','p','keys']);
const expected=model.base.slice(),keys=model.faceKeys();
for(let j=0;j<4;j++)for(let i=0;i<expected.length;i++)expected[i]+=keys[j*expected.length+i]*sliders[j]*.00001;
assert.deepEqual(model.pos,expected);
model.setSplit(true);model.updateMesh({face:sliders});
assert.deepEqual(seen,['q','t','p','keys','f','b']);
assert.deepEqual(model.face.geometry.index.array,model.dec('f',Uint32Array));
assert.deepEqual(model.rear.geometry.index.array,model.dec('b',Uint32Array));
const count=seen.length;
model.setSplit(false);model.updateMesh({face:sliders});model.setSplit(true);model.updateMesh({face:sliders});
assert.equal(seen.length,count,'no repeat decode');
console.log('PASS actual model bytes, lazy keys, lazy split, same morph coordinates and indices; node initial mesh+normals '+bootMs.toFixed(1)+' ms');
async function exercise({corrupt=false,missing=false,slow=false}={}){
 const ids=['studio-three','studio-compress','studio-model-data','studio-app','studio-ui-script','studio-print-core','studio-print-ui'];
 const code={...Object.fromEntries(ids.map(id=>[id,src(id)])),
  'studio-app':corrupt?'throw Error("simulated shader error")':'globalThis.appRan=true',
  'studio-ui-script':'globalThis.uiRan=true',
  'studio-print-core':'globalThis.coreRan=true',
  'studio-print-ui':'globalThis.printRan=true'};
 if(missing)delete code['studio-model-data'];
 const nodes=new Map([...ids.map(id=>[id,{textContent:code[id],remove(){nodes.delete(id)}}]),...['studioBoot','studioBootMessage','studioBootRetry','note','panel'].map(id=>[id,{hidden:false,textContent:''}])]);
 const listeners={},executed=[],timers=new Map();let serial=0,ctx;
 const document={readyState:'loading',getElementById:id=>nodes.get(id),addEventListener:(name,cb)=>listeners[name]=cb,createElement:()=>({remove(){}}),head:{appendChild(script){executed.push(script.textContent);try{vm.runInContext(script.textContent,ctx)}catch(e){listeners.error({message:e.message})}}}};
 const env={document,performance,console:{warn(){},error(){},log(){}},location:{reload(){}},setTimeout(fn,ms){if(ms>1){timers.set(++serial,fn);return serial}return setTimeout(fn,0)},clearTimeout(id){timers.delete(id)},addEventListener:(name,cb)=>listeners[name]=cb};
 env.window=env;ctx=vm.createContext(env);vm.runInContext(src('studio-boot'),ctx);
 assert.equal(executed.length,0);
 const promise=listeners.DOMContentLoaded();await promise;
 if(corrupt||missing){assert.equal(ctx.studioBoot.ready,false);assert.equal(nodes.get('studioBootRetry').hidden,false);assert.match(nodes.get('studioBootMessage').textContent,/载入异常/);assert(!ctx.printRan);return}
 assert(ctx.appRan&&ctx.printRan&&ctx.coreRan&&ctx.uiRan);
 assert.equal(ctx.studioBoot.ready,false,'script initialization is not a rendered frame');
 if(slow){for(const timer of timers.values())timer();assert(!nodes.get('studioBootRetry').hidden)}
 ctx.studioBoot.frame();assert(ctx.studioBoot.ready);assert(nodes.get('studioBoot').hidden);assert.equal(nodes.get('panel').inert,false);
 ctx.studioBoot.contextLost();assert(!ctx.studioBoot.ready);assert(!nodes.get('studioBoot').hidden);
 ctx.studioBoot.contextRestored();ctx.studioBoot.frame();assert(ctx.studioBoot.ready);
}
await exercise();await exercise({slow:true});await exercise({corrupt:true});await exercise({missing:true});
console.log('PASS staged loader, first-frame contract, slow load, missing data, script failure and context recovery (simulated DOM)');
