import fs from 'node:fs';import {parseHTML} from '/tmp/link.mjs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';const require=createRequire(import.meta.url),THREE=require('../three.js'),fflate=require('../fflate.js');
const harness=fs.readFileSync('dj054/qa.mjs','utf8');const start=harness.slice(harness.indexOf('const html='),harness.indexOf('(async()=>')).replace("hash:'#try'","hash:'',search:'?flat=1'");
const check=`
assert.equal(state.oral,4);assert.equal(sampleView,1);assert.equal(group,4);assert.ok(!$('m9'));assert.ok($('oralSet').children[4].classList.contains('on'));
let texts=[];const ctx={fillText(s){texts.push(s)}};$('section51').getContext=()=>new Proxy(ctx,{get:(t,k)=>t[k]||(()=>{})});
function checkFlat(){const m=spec(state),g=archMesh(state,m,field(state));assert(g.v.every(Number.isFinite));audit(g);let last=Infinity;for(let j=0;j<=224;j++){const x=m.a*m.d53.end*j/224,c=crown53(m,m.d53,x);assert.ok(c.fang===0&&c.exposed>0&&c.exposed<=last+1e-6);last=c.exposed}return g.v}
let old=checkFlat();setSample(5);flush();assert.ok(texts.includes('一体牙根'));
for(const k of [7,8,10]){const e=$('m'+k);assert(!e.disabled);e.value=60;e.oninput();e.onchange();flush();let g=checkFlat();assert(g.some((v,i)=>Math.abs(v-old[i])>.02));$('undo').onclick();flush()}
$('oralSet').children[3].onclick();flush();assert.ok($('m9')&&!$('m9').disabled);$('undo').onclick();flush();assert.ok(!$('m9'));assert.equal(state.oral,4);console.log('PASS: continuous arch, section, sliders, switch and undo');
`;
eval(start+check+harness.slice(harness.lastIndexOf('`;')));
