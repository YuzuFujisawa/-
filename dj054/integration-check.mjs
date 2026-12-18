// End-to-end startup and control wiring using the generated HTML, real
// Three.js geometry and a simulated DOM/renderer. No browser dependencies.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {performance} from 'node:perf_hooks';

const html=fs.readFileSync(process.env.PREVIEW_HTML||new URL('../V9.2-Preview.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script id="([^"]+)"([^>]*)>([\s\S]*?)<\/script>/g)];
const voidTags=new Set(['input','meta','link','br','hr','img']);
const frames=[],windows=new Map(),errors=[];
const canvas2d=new Proxy({}, {get:(t,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:50}):t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)});
let ctx;
class Node {
 constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.parent=null;this.style={setProperty(k,v){this[k]=v}};this.dataset={};this.className='';this.hidden=false;this.disabled=false;this.checked=false;this.value='';this.text='';this.clientWidth=390;this.clientHeight=550;this.events={};this.classList={
  contains:a=>this.className.split(/\s+/).includes(a),
  toggle:(a,force)=>{const s=new Set(this.className.split(/\s+/).filter(Boolean));const yes=force??!s.has(a);if(yes)s.add(a);else s.delete(a);this.className=[...s].join(' ');return yes},
  add:a=>this.classList.toggle(a,true),remove:a=>this.classList.toggle(a,false)
 }}
 get id(){return this.attrs.id||''}set id(v){this.attrs.id=v}
 get firstChild(){return this.children[0]}
 get lastChild(){return this.children.at(-1)}
 get textContent(){return this.text+this.children.map(c=>c.textContent).join('')}
 set textContent(t){this.replaceChildren();this.text=String(t)}
 get innerHTML(){return this.children.map(c=>c.outerHTML).join('')||this.text}
 get outerHTML(){return '<'+this.tag+'>'+this.textContent+'</'+this.tag+'>'}
 set innerHTML(h){this.replaceChildren(...parse(h).children)}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='class')this.className=String(v);else if(['min','max','step','value','type','title','href'].includes(k))this[k]=String(v);else if(['hidden','disabled','checked'].includes(k))this[k]=true}
 getAttribute(k){return this.attrs[k]??null}
 append(...nodes){for(const n of nodes){n.remove();n.parent=this;this.children.push(n)}}
 appendChild(n){this.append(n);if(this===document.head&&n.tag==='script')execute(n.textContent);return n}
 insertBefore(n,b){n.remove();const i=this.children.indexOf(b);assert(i>=0);this.children.splice(i,0,n);n.parent=this;return n}
 replaceChildren(...nodes){for(const c of this.children)c.parent=null;this.children=[];this.text='';this.append(...nodes)}
 remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null}}
 descendants(){return this.children.flatMap(c=>[c,...c.descendants()])}
 querySelectorAll(q){const tags=q.split(',');return this.descendants().filter(c=>tags.includes(c.tag))}
 querySelector(q){return this.querySelectorAll(q)[0]??null}
 contains(n){return n===this||this.descendants().includes(n)}
 closest(q){return this.tag===q?this:this.parent?.closest(q)||null}
 addEventListener(n,fn){(this.events[n]??=[]).push(fn)}
 getContext(){return canvas2d}
 getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight}}
 showModal(){this.open=true}close(){this.open=false}setPointerCapture(){}
 select(){}click(){return this.onclick?.()}
}
function parse(h){
 const root=new Node('root'),stack=[root];
 for(const m of h.matchAll(/<!--[\s\S]*?-->|<![^>]*>|<\/?([a-zA-Z][\w:-]*)(?:"[^"]*"|'[^']*'|[^'"<>])*?>|[^<]+/g)){
  const raw=m[0];if(raw.startsWith('<!'))continue;
  if(!m[1]){stack.at(-1).text+=raw;continue}
  const tag=m[1].toLowerCase();
  if(raw.startsWith('</')){if(stack.at(-1).tag===tag)stack.pop();continue}
  const el=new Node(tag),attrs=raw.slice(m[1].length+1,-1);
  for(const a of attrs.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)){
   const [,k,v,w,x]=a;el.setAttribute(k,v??w??x??'')
  }
  stack.at(-1).append(el);if(!voidTags.has(tag)&&!raw.endsWith('/>'))stack.push(el)
 }
 return root
}
const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/g,'');
const root=parse(markup);
const document={
 head:root.descendants().find(n=>n.tag==='head')||new Node('head'),body:root.descendants().find(n=>n.tag==='body'),
 readyState:'loading',getElementById:id=>root.descendants().find(n=>n.id===id)||null,
 createElement:tag=>new Node(tag),createElementNS:(ns,tag)=>new Node(tag),
 addEventListener:(name,fn)=>windows.set(name,fn)
};
for(const [,id,attrs,source] of scripts){const el=new Node('script');el.id=id;el.text=source;document.body.append(el)}
const storage=new Map(),context={document,console:{log(){},warn(){},error(e){errors.push(String(e))}},performance,URLSearchParams,TextEncoder,TextDecoder,atob,btoa,Blob,
 setTimeout(fn,ms){if(ms<1)return setTimeout(fn,0);return 1},clearTimeout(){},
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
 location:{hash:'',search:'?eyes=1',reload(){}},navigator:{},
 addEventListener:(n,fn)=>windows.set(n,fn),matchMedia:()=>({matches:true}),devicePixelRatio:3,
 requestAnimationFrame:fn=>{frames.push(fn);return frames.length},
 ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},
};
if(process.env.PREVIEW_HTML)storage.set('dj053:arch:1','PRODUCTION DRAFT');
context.window=context;ctx=vm.createContext(context);
class FakeRenderer{
 constructor(){this.debug={};this.info={render:{triangles:0}};this.ratio=1}
 getPixelRatio(){return this.ratio}setPixelRatio(n){this.ratio=n}setSize(){}
 getContext(){return {isContextLost:()=>false}}
 render(scene){let count=0;scene.traverseVisible(n=>{if(n.isMesh)count+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3});this.info.render.triangles=count}
}
function execute(source){
 try{vm.runInContext(source,ctx);if(context.THREE)context.THREE.WebGLRenderer=FakeRenderer}
 catch(e){errors.push(e.stack);windows.get('error')?.({message:e.message})}
}
execute(document.getElementById('studio-boot').textContent);
await windows.get('DOMContentLoaded')();
function flush(){for(let i=0;frames.length&&i<20;i++)frames.shift()();assert.equal(frames.length,0);assert.deepEqual(errors,[])}
flush();
const test=(code)=>vm.runInContext(code,ctx);
const $=id=>document.getElementById(id);
assert(context.studioBoot.ready,$('studioBootMessage').textContent);
assert.equal(test('eyeMode'),2);assert.equal($('tabs').children.length,4);assert.equal($('eyeModes').children.length,3);
assert($('presets').hidden);assert(!$('eyePort').hidden);assert.equal($('portEdit').children.length,5);
assert.equal($('winRanges').children.length,5);
const first=test('state.port[0]');$('sight0').value=first+1;$('sight0').oninput();$('sight0').onchange();flush();
assert.equal(test('state.port[0]'),first+1);
$('fullBuild').onclick();
assert($('whole').open);
assert(!$('printQA-insert').checked);
$('printQA-insert').checked=true;$('printQA-insert').onchange();
assert($('printQA-report').hidden&&$('printQA-exports').hidden);
$('printQA-insert').checked=false;$('printQA-insert').onchange();
assert.equal(+$('port0').value,first+1);
assert.match($('eyeGap').textContent,/净距/);
$('port0').value=first+2;$('port0').oninput();$('port0').onchange();flush();
assert.equal(+$('sight0').value,first+2);
assert.equal(test('state.port[0]'),first+2);
assert.equal(test('state.portStyle'),'B');assert.equal(+$('sight0').min,50);assert.equal(+$('sight0').max,80);assert.equal(+$('sight0').step,1);
// Force a collision by choosing legal parameters searched from the actual curve.
test('state.port=[50,39,39,12,-10];see4()');
if(test('portGap(state).mm')>=3){
 test('for(let d=50;d<=80;d+=2){state.port=[d,39,39,12,0];if(portGap(state).mm<3)break}see4()')
}
assert(test('portGap(state).mm')<3);assert($('run4').disabled);
const gapWarning=$('msg4').textContent;
assert.match(gapWarning,/重叠|小于 3/);
for(const name of ['chin','insert','smooth','nose']){
 const option=$('printQA-'+name);
 option.checked=!option.checked;option.onchange();
 assert.equal($('msg4').textContent,gapWarning);assert($('run4').disabled);
 assert($('get4').hidden&&$('printQA-report').hidden);
 option.checked=!option.checked;option.onchange();
}
$('reset4').onclick();flush();assert(!$('run4').disabled);
$('exit4').onclick();assert(!$('whole').open);
$('eyeModes').children[1].onclick();flush();assert(!$('detail').hidden&&$('eyePort').hidden);
$('eyeModes').children[0].onclick();flush();assert(!$('presets').hidden&&$('eyePort').hidden);
$('tabs').children[1].onclick();flush();assert.equal(test('group'),2);
$('views').children[4].onclick();flush();assert(test('splitLoaded'));
$('views').children[0].onclick();flush();
$('tabs').children[3].onclick();flush();assert.equal(test('group'),4);
// The existing flat-tooth controls and old draft format must survive.
test('state.mouth=[34,96,46,0,66,16,30];state.oral=4;rows53();commit()');flush();
assert.equal($('oralSet').children.length,5);assert(!$('m13').disabled);assert(!$('m9'));
const flat=test('(()=>{let m=spec(state),g=archMesh(state,m,field(state));audit(g);return Array.from({length:225},(_,j)=>crown53(m,m.d53,m.a*m.d53.end*j/224))})()');
assert(flat.every((c,i)=>c.fang===0&&c.exposed>0&&(i===0||c.exposed<=flat[i-1].exposed+1e-6)));
const archData=()=>test('archMesh(state,spec(state),field(state)).v');
const before=archData();
for(const k of [7,8,10,13]){
 const slider=$('m'+k);assert(slider&&!slider.disabled);slider.value=k===13?45:60;slider.oninput();slider.onchange();flush();
 const now=archData();assert(now.some((v,i)=>Math.abs(v-before[i])>.015),'tooth slider '+k+' must change geometry');
 $('undo').onclick();flush();assert.equal(test('state.oral'),4);
}
$('oralSet').children[3].onclick();flush();assert($('m9')&&!$('m9').disabled);
$('undo').onclick();flush();assert.equal(test('state.oral'),4);assert(!$('m9'));
assert.equal(test('(()=>{const old=exportState();delete old.toothGauge;return clean(old).toothGauge})()'),0);
assert.equal(test('audit(lipTool(spec(state),field(state))).edges'),0);
if(process.env.PREVIEW_HTML){
 assert.equal(storage.get('dj053:arch:1'),'PRODUCTION DRAFT');assert(storage.has('mogusha:v9-preview:1'));
}
console.log('PASS full staged page, actual preview geometry, eye subpages, synchronized view-window controls, gap guard, split, flat teeth (simulated DOM/GPU)');
