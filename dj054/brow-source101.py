"""python3 dj054/brow-source101.py STAGED_DJ054 NEW_SCRATCH
Capture both original cutter solids and inner/outer skins on the actual export path.
No changes to the saved application, production assets or mesh coordinates.
"""
from pathlib import Path
from tempfile import NamedTemporaryFile
import subprocess,sys
stage,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
out.mkdir(parents=True,exist_ok=False)
source=(stage/'viewport-check.mjs').read_text()
source=source[:source.index("if(i===5&&process.argv[4]==='extreme')")]
anchor='const g=portTool(s,side,refined||{v,f:body},w);'
assert (stage/'app.js').read_text().count(anchor)==1
source=source.replace("const model=new Function('D','fflate','THREE',code)",f"""
const samples=new Map();
globalThis.capture101=(key,g)=>samples.set(key,g);
const traced=code.replace('{anchor}',"$&globalThis.capture101(side,g);globalThis.capture101('outer',refined||{{v,f:body}});globalThis.capture101('inner',{{v:w,f:body}});");
const model=new Function('D','fflate','THREE',traced)""")
source+="""
samples.set('front',out.front);
assert.equal(samples.size,5);
for(const [key,g] of samples)fs.writeFileSync(path.join(process.argv[5],d+'-'+key+'.stl'),model.binary(g));
"""
with NamedTemporaryFile(mode='w',suffix='.mjs',dir=stage) as tmp:
    tmp.write(source)
    tmp.flush()
    for gap in (80,50,60):
        subprocess.run(['node',tmp.name,str(gap),'0','extreme',str(out)],check=True)
