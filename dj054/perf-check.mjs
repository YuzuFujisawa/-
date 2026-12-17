import fs from 'node:fs';import assert from 'node:assert/strict';
const s=fs.readFileSync(new URL('app.js',import.meta.url),'utf8');
const block=s.slice(s.indexOf('const previewPartsCache='),s.indexOf('function syncOral('));
const test=new Function('assert',block+`
let builds=0;const c=new Map(),build=()=>({id:++builds});
const a=memoPreview(c,'a',build);assert.equal(memoPreview(c,'a',build),a);assert.equal(builds,1);
memoPreview(c,'b',build);memoPreview(c,'c',build);assert.equal(c.size,2);assert(!c.has('a'));assert(c.has('b'));assert(c.has('c'));
const state={face:[0,0,0,0],mouth:[34,96,46,0,66,16,30],oral:4,dent:[0,0,0,0,0,0],toothGauge:0};
const key=oralPreviewKey(state);state.toothGauge=45;assert.notEqual(oralPreviewKey(state),key);state.toothGauge=0;state.dent[0]=40;assert.notEqual(oralPreviewKey(state),key);
`);test(assert);
assert(s.includes('if(sampleView){built=previewParts(s);'));
assert(s.includes("stage('合并口部结构');let p=fusedArch(K,s,makeParts(s))"));
assert(s.includes('let p=fusedArch(K,state,makeParts(state))'));
console.log('PASS: preview cache hits, 2-entry eviction, parameter invalidation; exports remain uncached');
