"""Exercise +100 print report, resulting STL and stale links from built HTML.
python3 dj054/neck-download101.py STAGED_DJ054 PARTS
Uses the Node DOM adapter in download-check.mjs. The browser is not emulated.
"""
from pathlib import Path
from tempfile import NamedTemporaryFile
import sys,subprocess
root,parts=map(lambda s:Path(s).resolve(),sys.argv[1:])
s=(root/'download-check.mjs').read_text()
s=s[:s.index("assert.deepEqual(report.results.grooveSegments")]
s=s.replace('return {headBuild,solidKernel04','return {pos,base,L,keys:faceKeys(),headBuild,solidKernel04')
s=s.replace("await $('run4').onclick();","""ctx.state.face=[100,100,100,100];
model.pos.set(model.base);
for(let j=0;j<4;j++)for(let i=0;i<model.L;i++)model.pos[i]+=ctx.state.face[j]*.00001*model.keys[j*model.L+i];
await $('run4').onclick();""")
s+="""
assert(report.results.neckWeld.shift>0&&report.results.neckWeld.shift<=.00007);
assert($('get4').hidden&&$('printQA-exports').hidden);
$('printQA-ack').checked=true;$('printQA-ack').onchange();
assert(!$('get4').hidden);
for(const b of $('printQA-exports').children)b.onclick();
$('get4').onclick();
const zip=fflate.unzipSync(files.get('DJ054-fit.zip'));
for(const name of ['front','back']){
 const bytes=files.get('DJ054-'+name+'.stl');
 assert.deepEqual(bytes,zip[name+'.stl']);
 assert(Buffer.from(bytes).equals(fs.readFileSync(process.argv[2]+'/positive-'+name+'.stl')));
}
$('printQA-bevel').checked=false;$('printQA-bevel').onchange();
assert($('get4').hidden&&$('printQA-report').hidden&&$('printQA-exports').hidden&&!$('printQA-ack').checked);
console.log('PASS +100 repair report, review gate, STL, ZIP and bevel option change');
"""
with NamedTemporaryFile(mode='w',suffix='.mjs',dir=root) as tmp:
    tmp.write(s)
    tmp.flush()
    subprocess.run(['node',tmp.name,str(parts)],check=True)
