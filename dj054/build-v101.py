"""Build V10.1 without modifying V10 sources, preview or production.
python3 -B dj054/build-v101.py [--stage NEW_DIRECTORY]
"""
from pathlib import Path
import argparse,runpy,subprocess,sys,tempfile,shutil
src=Path(__file__).resolve().parent
base=runpy.run_path(str(src/'build-v10.py'))
replace=base['replace']
def build(root):
    # Isolate the older builder as it writes HTML beside its own source tree.
    with tempfile.TemporaryDirectory() as tmp:
        first=Path(tmp)
        shutil.copyfile(src.parent/'V9.1-UI.css',first/'V9.1-UI.css')
        shutil.copytree(src,first/'dj054',ignore=shutil.ignore_patterns('__pycache__','*.stl','node_modules','.git'))
        runpy.run_path(str(first/'dj054/build-v10.py'))['build'](root)
    out=root/'dj054'
    app=(out/'app.js').read_text()
    app=replace(app,'function portTool(s,side,outer,inner){',(src/'neck101.js').read_text()+'function portTool(s,side,outer,inner){')
    app=replace(app,'insertBack=false,detail=true){','insertBack=false,detail=true,bevel=true){')
    app=replace(app,'let neck=cut(circle(0,36,79,85,144),2,-210,-71);',"""let neck;
 if(bevel){
  const cutter=neckEntry101(refined||{v,f:body},{v:w,f:body});
  audit(cutter);neck=verify(mesh(cutter.v,cutter.f),'颈口外侧倒角');
 }else neck=cut(circle(0,36,79,85,144),2,-210,-71);
 """)
    app=replace(app,'function neckEntry101(surface,inside){',(src/'neck-weld101.js').read_text()+'function neckEntry101(surface,inside){')
    app=replace(app,'let eyeWeld=null,socketWeld=null;', 'let eyeWeld=null,socketWeld=null,neckWeld=null;')
    app=replace(app,'const repaired=weldCut91(g,shape(s).pts,lower&&mouth.op?lipRing(mouth,1.55):null);',
                'const repaired=weldCut91(g,shape(s).pts,lower&&mouth.op?lipRing(mouth,1.55):null)||(bevel&&neckWeld101(g));')
    app=replace(app,"if(repaired.region==='socket')socketWeld","if(repaired.region==='neck')neckWeld={shift:repaired.shift};else if(repaired.region==='socket')socketWeld")
    app=replace(app,'sliver&&prev.dot(next)<.9999',"(sliver||region==='neck')&&prev.dot(next)<.9999")
    app=replace(app,'socketWeld,qaLoops:', 'socketWeld,neckWeld,qaLoops:')
    (out/'app.js').write_text(app)
    panel=out/'print-qa-panel.html'
    panel.write_text("""<label class="printQA-surface"><input id="printQA-bevel" type="checkbox" checked style="width:22px;height:22px;flex:none;accent-color:var(--a)">V10.1 颈口两侧倒角（试验）</label>
<p style="margin:0 0 10px">仅修整打印件颈口外沿。请复查接缝和实际佩戴净空。关闭倒角可对照 V10。</p>
"""+panel.read_text().replace('关闭局部细分可对照 V9.2','同时关闭局部细分与颈口倒角可对照 V9.2'))
    ui=out/'print-qa-ui.js'
    code=replace(ui.read_text(),"build:'10.0-preview'","build:'10.1-preview'")
    code=replace(code,"$('printQA-detail').onchange=","$('printQA-bevel').onchange=$('printQA-detail').onchange=")
    code=replace(code,"detail:checked('detail')","detail:checked('detail'),bevel:checked('bevel')")
    code=replace(code,'options.insertBack,options.detail);','options.insertBack,options.detail,options.bevel);')
    code=replace(code,'  result.eyeWeld=out.eyeWeld||null;', '''  result.neckWeld=out.neckWeld||null;
  result.eyeWeld=out.eyeWeld||null;''')
    code=replace(code,'  if(result.eyeWeld)row(','''  if(result.neckWeld)row('颈口微小边修复',['已合并颈口切面的一条极短边，位移 '+fmt(result.neckWeld.shift,8)+' mm，已重新预检。'],'warn');
  if(result.eyeWeld)row(''')
    ui.write_text(code)
    for f in [*out.glob('*.mjs'),out/'build.py',out/'regression92.py']:
        t=f.read_text().replace('V10-Preview.html','V10.1-Preview.html')
        if f.name=='build.py':
            t=t.replace('V10 鼻尖细分试验','V10.1 颈口倒角试验').replace('V10 试验','V10.1 试验').replace('STL 打印中心 V10','STL 打印中心 V10.1')
        if f.name=='closed-check.mjs':
            t=replace(t,"process.env.QA_V92!=='1');","process.env.QA_V92!=='1',process.env.QA_V92!=='1'&&process.env.QA_V10!=='1');")
            t=replace(t,"'custom','original'", "'custom','positive','mixed','reverse','original'")
            t=replace(t,"if(id==='custom')s.face=[16,32,-46,-92];","""if(id==='custom')s.face=[16,32,-46,-92];
 if(id==='positive')s.face=[100,100,100,100];
 if(id==='mixed')s.face=[100,-100,100,-100];
 if(id==='reverse')s.face=[-100,100,-100,100];""")
            t=replace(t,'  assert.deepEqual(model.pos,before);',"""  if(id==='positive'){
   assert(out.neckWeld?.shift>0&&out.neckWeld.shift<=.00007);
   console.log('neckWeld',out.neckWeld);
  }else assert.equal(out.neckWeld,null);
  assert.deepEqual(model.pos,before);""")
        if f.name=='regression92.py':
            t=replace(t,'raw v4 custom','raw v4 custom positive mixed reverse')
        if f.name=='integration-check.mjs':
            t=replace(t,"'nose','detail']","'nose','detail','bevel']")
        if f.name=='download-check.mjs':
            t=replace(t,"$('printQA-detail').checked=true;","$('printQA-bevel').checked=true;$('printQA-detail').checked=true;")
            t=replace(t,"'10.0-preview'","'10.1-preview'")
            t=replace(t,'detail:true,shellTarget','detail:true,bevel:true,shellTarget')
        f.write_text(t)
    subprocess.run([sys.executable,'-B',str(out/'build.py')],check=True)
    shutil.copyfile(root/'V10.1-Preview.html',src.parent/'V10.1-Preview.html')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--stage',type=Path)
    stage=p.parse_args().stage
    if stage:
        stage.mkdir(parents=True,exist_ok=False)
        build(stage.resolve())
    else:
        with tempfile.TemporaryDirectory() as tmp:build(Path(tmp))
