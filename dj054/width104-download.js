
if(process.env.QA_WIDTH){
 const mm=+process.env.QA_WIDTH;
 ctx.state=model.empty();ctx.state.face.fill(-100);ctx.state.side104=mm;
 $('printQA-nose').checked=true;$('printQA-insert').checked=false;
 $('printQA-reduce').checked=lite;$('printQA-reduce').onchange();
 $('fit103-default').onclick();
 await $('run4').onclick();$('printQA-report').onclick();
 const r=JSON.parse(files.get('DJ054-print-qa.json'));
 assert.equal(r.status,'review-required',r.error);
 assert.equal(r.settings.side104,mm);
 const fit=r.results.fit;
 assert.equal(fit.crossings,0);
 if(mm===8)assert(fit.worst.distance>=20&&fit.below20===0);
 else assert(fit.worst.distance<20&&fit.below20>0);
 assert($('get4').hidden);
 $('printQA-ack').checked=true;$('printQA-ack').onchange();
 for(const b of $('printQA-exports').children)b.onclick();
 $('get4').onclick();
 const prefix='DJ054-W'+mm+'-';
 const bundle=fflate.unzipSync(files.get(prefix+'fit.zip'));
 assert.equal(JSON.parse(fflate.strFromU8(bundle['DJ054.json'])).side104,mm);
 assert(fflate.strFromU8(bundle['README.txt']).includes(mm+' mm'));
 for(const k of ['front','back']){
  const file=k+'.stl';
  assert.deepEqual(bundle[file],files.get(prefix+file));
  if(process.env.WIDTH_REFERENCE)assert(Buffer.from(bundle[file]).equals(fs.readFileSync(process.env.WIDTH_REFERENCE+'/extreme-'+file)));
 }
 console.log('PASS width',mm,'min',fit.worst.distance,'below20',fit.below20);
}
