// Exercise the live section, cached trial model and mouth-only ZIP.
const annotation=[];
canvas2d.fillText=label=>annotation.push(label);
test('state.index=4;state.oral=2;setSample(5);commit()');flush();
assert(annotation.some(s=>s.startsWith('剖切位置 12.9')));
assert(annotation.some(s=>s.startsWith('牙背 3.6 mm')),annotation.join(';'));
test('state.oral=4;commit()');flush();
const oldBowl=test('built.bowl.v.slice()'),wide=test('built.plate.v.slice()');
$('printQA-insert').checked=true;$('printQA-insert').onchange();flush();
assert(test('built.bowl.v').some((x,i)=>x>oldBowl[i]+.15));
assert.deepEqual(test('built.plate.v'),wide);
$('printQA-chin').checked=false;$('printQA-chin').onchange();flush();
assert.notDeepEqual(test('built.plate.v'),wide);
$('printQA-chin').checked=true;$('printQA-chin').onchange();flush();
assert.deepEqual(test('built.plate.v'),wide);
await test('solidKernel04().then(k=>globalThis.k106=k)');
for(const on of [true,false]){
 $('printQA-insert').checked=on;$('printQA-insert').onchange();flush();
 const bundle=test('fflate.unzipSync(exportMouth(k106))');
 const ref=test('binary(headBuild(k106,state,()=>{},true,true,true,'+on+').insert)');
 assert(Buffer.from(bundle['02-insert.stl']).equals(Buffer.from(ref)));
 assert(Buffer.from(bundle['01-lip.stl']).equals(Buffer.from(test('binary(built.plate)'))));
 assert(Buffer.from(bundle['Readme.txt']).toString().includes('3.25 mm · 口腔背面补厚'+(on?'开':'关')));
}
console.log('PASS trial plate and insert, options, cached section and actual single-fang gauge');
