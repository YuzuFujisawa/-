import fs from 'node:fs';import {parseHTML} from '/tmp/link.mjs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';const require=createRequire(import.meta.url),THREE=require('../three.js'),fflate=require('../fflate.js');
const harness=fs.readFileSync('dj054/qa.mjs','utf8');const start=harness.slice(harness.indexOf('const html='),harness.indexOf('(async()=>')).replace("hash:'#try'","hash:'',search:'?flat=1'");
const check=`
assert.equal(state.oral,4);assert.equal(sampleView,1);assert.equal(group,4);assert.ok(!$('m9'));assert.ok($('oralSet').children[4].classList.contains('on'));
let texts=[];const ctx={fillText(s){texts.push(s)}};$('section51').getContext=()=>new Proxy(ctx,{get:(t,k)=>t[k]||(()=>{})});
function checkFlat(){const m=spec(state),g=archMesh(state,m,field(state));assert(g.v.every(Number.isFinite));audit(g);let last=Infinity;for(let j=0;j<=224;j++){const x=m.a*m.d53.end*j/224,c=crown53(m,m.d53,x);assert.ok(c.fang===0&&c.exposed>0&&c.exposed<=last+1e-6);last=c.exposed}return g.v}
let old=checkFlat();setSample(5);flush();assert.ok(texts.includes('一体牙根'));
for(const k of [7,8,10]){const e=$('m'+k);assert(!e.disabled);e.value=60;e.oninput();e.onchange();flush();let g=checkFlat();assert(g.some((v,i)=>Math.abs(v-old[i])>.02));$('undo').onclick();flush()}
$('oralSet').children[3].onclick();flush();assert.ok($('m9')&&!$('m9').disabled);$('undo').onclick();flush();assert.ok(!$('m9'));assert.equal(state.oral,4);
// Oral thickness is a new range. It preserves the continuous front and remains editable in old drafts.
let g0=checkFlat();assert.equal(state.toothGauge,0);$('banks53').children[0].onclick();flush();assert(!$('m13').disabled);$('m13').value=45;$('m13').oninput();flush();let g1=archMesh(state,spec(state),field(state));assert(g1.v.some((v,i)=>Math.abs(v-g0[i])>.015));let oldDraft=clean(JSON.parse(fs.readFileSync('dj05/trial.json')));assert.equal(oldDraft.toothGauge,0);
// Rounded lip aperture cutter must form a single closed mesh.
let lip=lipTool(spec(state),field(state));assert.equal(audit(lip).edges,0);
// Eye/view geometry: report both overlap and nearest distinct point distance.
let eye=displaced(state),win=sightLoop(state),check=gap2D(eye,win);assert(Number.isFinite(check.mm));assert(check.p&&check.q);
console.log('PASS: continuous row, root thickness slider, legacy draft, rounded lip, eye clearance');
`;
eval(start+check+harness.slice(harness.lastIndexOf('`;')));
