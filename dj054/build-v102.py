"""python -B dj054/build-v102.py [--stage NEW_DIRECTORY]"""
import argparse,os,runpy,shutil,subprocess,sys,tempfile
from pathlib import Path
src=Path(__file__).resolve().parent
os.environ['PYTHONUTF8']='1'
replace=runpy.run_path(str(src/'build-v10.py'))['replace']
def build(root):
    # Legacy builders emit copies next to themselves. Run them in isolation.
    with tempfile.TemporaryDirectory() as tmp:
        first=Path(tmp)
        shutil.copyfile(src.parent/'V9.1-UI.css',first/'V9.1-UI.css')
        shutil.copytree(src,first/'dj054',ignore=shutil.ignore_patterns('__pycache__','*.stl','node_modules','.git'))
        subprocess.run([sys.executable,'-B',str(first/'dj054/build-v101.py'),'--stage',str(root)],check=True)
    out=root/'dj054'
    def save(file,s):
        file.write_bytes(s.encode('utf8'))
    a=(out/'app.js').read_text(encoding='utf8')
    a=replace(a,'function neckEntry101(', (src/'neck102.js').read_text(encoding='utf8')+'function neckEntry101(')
    a=replace(a,"let shell=verify(sub(sub(outer,inner),neck),'壳体');",
              "const hollow=sub(outer,inner),shell=verify(sub(hollow,neck),'壳体');")
    a=replace(a,"let front=verify(both(shell,seam(-.24))", """const plane=seam(-.24);
 donor=bevel?verify(both(shell,plane),'颈口局部'):null;
 const backPlane=seam(.24);
 rearDonor=bevel?verify(sub(shell,backPlane),'后颈局部'):null;
 const straight=bevel?verify(sub(hollow,cut(circle(0,36,79,85,144),2,-210,-71)),'直切壳体'):shell;
 let front=verify(both(straight,plane)""")
    a=replace(a,'let g={v:mm.vertProperties,f:mm.triVerts};\n  try{audit(g)}',
              """let g={v:mm.vertProperties,f:mm.triVerts};
  if(donor)g=neckPatch102(g,(eyeLoop?donor:rearDonor).getMesh());
  try{audit(g)}""")
    a=replace(a,'let eyeWeld=null,socketWeld=null,neckWeld=null;', 'let donor=null,rearDonor=null,eyeWeld=null,socketWeld=null,neckWeld=null;')
    a=replace(a,'sub(shell,seam(.24))','sub(straight,backPlane)')
    # Extreme faces can bring the ear root into the neck band.
    a=replace(a,"front=verify(add(front,ext),'并耳'+k)", """front=verify(add(front,ext),'并耳'+k);
 if(donor)donor=verify(add(donor,ext),'倒角并耳'+k)""")
    a=replace(a,"back:output(back,'后壳')","back:rearMesh")
    a=replace(a,"const faceMesh=output(front,'前脸',outline);","""const faceMesh=output(front,'前脸',outline),rearMesh=output(back,'后壳');
 if(donor){
  const joined=verify(mesh(faceMesh.v,faceMesh.f),'倒角前壳');
  const rear=verify(mesh(rearMesh.v,rearMesh.f),'倒角后壳');
  checkGap(joined,rear,'拼接前后壳');
  if(ins){checkGap(joined,ins,'拼接口腔');checkGap(rear,ins,'拼接后壳与口腔')}
 }""")
    # The embedded kernel uses file URLs for Node's createRequire.
    a=a.replace('"file:///var/minis/workspace/dj04/M.cjs"',
                '(typeof process==="object"&&process.versions?.node?process.getBuiltinModule("url").pathToFileURL(process.cwd()+"/M.cjs").href:"file:///M.cjs")')
    a=replace(a,'function neckPatch102(', (src/'reduce102.js').read_text(encoding='utf8')+'function neckPatch102(')
    a=replace(a,'detail=true,bevel=true){','detail=true,bevel=true,reduce=false){')
    a=replace(a,"const faceMesh=output(front,", "let faceMesh=output(front,")
    a=replace(a," if(donor){\n  const joined=", """ let reduction=null;
 if(reduce){
  stage('分区减面');
  const compact=reduce102(faceMesh,rearMesh,15);
  faceMesh=compact.front;rearMesh=compact.back;reduction=compact.stats;
 }
 if(donor||reduce){
  const joined=""")
    a=replace(a,'return {chin,insertStats:', 'return {reduction,chin,insertStats:')
    save(out/'app.js',a)
    for f in [*out.glob('*.mjs'),out/'build.py',out/'regression92.py',out/'print-qa-ui.js',out/'print-qa-panel.html']:
        t=f.read_text(encoding='utf8').replace('V10.1','V10.2').replace('10.1-preview','10.2-preview')
        if f.name=='build.py':
            t=replace(t,'tmp.write_text(page)',"tmp.write_bytes(page.encode('utf8'))")
        if f.name=='print-qa-panel.html':
            t="""<p style="margin:0 0 10px">试配提示：58 cm 头围、每侧 20 mm（含内衬）为设计目标。极窄脸型可能不足 20 mm，请先核对实际头宽、头长和内衬厚度。</p>
<label class="printQA-surface"><input id="printQA-reduce" type="checkbox" style="width:22px;height:22px;flex:none;accent-color:var(--a)">分区减面 · 约 15%（试验）</label>
<p style="margin:0 0 10px">仅减前后壳的平缓区域，口腔件保留原精度。关闭可保留完整面数。对照旧版时请关闭。</p>
"""+t
        if f.name=='print-qa-ui.js':
            t=replace(t,"$('printQA-bevel').onchange=", "$('printQA-reduce').onchange=$('printQA-bevel').onchange=")
            t=replace(t,"bevel:checked('bevel')","bevel:checked('bevel'),reduce:checked('reduce')")
            t=replace(t,"options.detail,options.bevel);","options.detail,options.bevel,options.reduce);")
            t=replace(t,"  result.neckWeld=", "  result.reduction=out.reduction;\n  result.neckWeld=")
            t=replace(t,"  if(result.neckWeld)row(", """  if(result.reduction){
   const r=result.reduction;
   row('前后壳分区减面',[r.before.toLocaleString('zh-CN')+' → '+r.after.toLocaleString('zh-CN')+' 面 · 减少 '+fmt(r.actual,2)+'%'],'good');
  }
  if(result.neckWeld)row(""")
        if f.name=='download-check.mjs':
            t=replace(t,"$('printQA-bevel').checked=true;", """const lite=process.env.QA_REDUCE==='1';
$('printQA-reduce').checked=lite;
$('printQA-bevel').checked=true;""")
            t=replace(t,'bevel:true,shellTarget','bevel:true,reduce:lite,shellTarget')
            t=replace(t,"assert(!zip['insert.stl']);","""assert(!zip['insert.stl']);
if(lite){
 assert.equal(report.results.reduction.before,294144);
 assert.equal(report.results.reduction.after,250022);
 assert.equal(report.results.reduction.percent,15);
 $('printQA-reduce').checked=false;$('printQA-reduce').onchange();
 assert($('get4').hidden&&$('printQA-exports').hidden&&!$('printQA-ack').checked&&$('printQA-report').hidden);
}else assert.equal(report.results.reduction,null);""")
            # Reordering triangles changes area-stratified origins. Verify the
            # shared-vertex flag against every downloaded pair, not its rank.
            t=replace(t," assert.equal(wall.thinSamples[0].sharedVertex,true);",""" assert.equal(wall.thinSamples.length,wall.belowTarget);
 assert.equal(wall.minimumSample,wall.thinSamples[0].distance);
 const stl=Buffer.from(zip[key+'.stl']);
 const corners=i=>{
  assert(Number.isInteger(i)&&i>=0&&i<stl.readUInt32LE(80));
  return [0,1,2].map(j=>{
   const k=96+50*i+12*j;
   return [0,4,8].map(d=>stl.readFloatLE(k+d)).join(',');
  });
 };
 for(const s of wall.thinSamples){
  const hit=corners(s.targetFace);
  assert.equal(s.sharedVertex,corners(s.sourceFace).some(p=>hit.includes(p)));
  assert(s.distance<3&&s.sourceFace!==s.targetFace);
 }
 assert.equal(wall.thinSamples.filter(s=>s.sharedVertex).length,wall.thinSharedVertex);""")
        if f.name=='integration-check.mjs':
            t=replace(t,"'detail','bevel']","'detail','bevel','reduce']")
        if f.name=='closed-check.mjs':
            t=replace(t,"process.env.QA_V10!=='1');","process.env.QA_V10!=='1',process.env.QA_REDUCE==='1');")
        if f.name=='regression92.py':
            t=replace(t,'lines = log.read_text()', "lines = log.read_text(encoding='utf8')")
        save(f,t)
    subprocess.run([sys.executable,'-B',str(out/'build.py')],check=True)
    shutil.copyfile(root/'V10.2-Preview.html',src.parent/'V10.2-Preview.html')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--stage',type=Path)
    stage=p.parse_args().stage
    if stage:build(stage.resolve())
    else:
        with tempfile.TemporaryDirectory() as tmp:build(Path(tmp)/'src')
