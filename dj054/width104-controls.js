// Staged preview must deform the shared buffer only once; legacy imports
// and history must never retain the previous shell size by accident.
const coords104=test('pos.slice()');
for(const mm of [4,8]){
 $('w104-'+mm).onclick();flush();
 assert.equal(test('state.side104'),mm);
 const delta=test('pos.slice()').map((v,i)=>Math.abs(v-coords104[i]));
 assert(delta.some(x=>x>mm-.001));
 assert(delta.every((x,i)=>i%3?x===0:x<mm+.00002));
 assert.equal(test('clean(exportState()).side104'),mm);
 assert.equal(test('clean({...exportState(),side104:undefined}).side104'),0);
 assert.throws(()=>test('clean({...exportState(),side104:12})'));
 assert.equal($('w104-'+mm).getAttribute('aria-pressed'),'true');
}
$('undo').onclick();flush();assert.equal(test('state.side104'),4);
$('redo').onclick();flush();assert.equal(test('state.side104'),8);
$('fullBuild').onclick();assert.match($('w104-current').textContent,/8 mm/);
$('w104-edit').onclick();flush();assert(!$('whole').open&&test('group')===2);
$('w104-0').onclick();flush();assert.deepEqual(test('pos.slice()'),coords104);
