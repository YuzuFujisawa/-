"""Standalone sizing preview. Run with Python -B dj054/build-v104.py [--stage NEW_DIR]."""
import argparse, os, runpy, shutil, subprocess, sys, tempfile
from pathlib import Path

src=Path(__file__).resolve().parent
os.environ['PYTHONUTF8']='1'
replace=runpy.run_path(str(src/'build-v10.py'))['replace']

def read(name):
    return (src/name).read_text(encoding='utf8')

def model(t):
    t=replace(t,"version:'DJ05',oral:0","version:'DJ05',side104:0,oral:0")
    t=replace(t,"s.face=a.face.slice();","""s.face=a.face.slice();
 if(a.side104!==undefined){
  if(![0,4,8].includes(a.side104))throw Error('不支持的头壳侧宽');
  s.side104=a.side104;
 }
 """)
    t=replace(t,'function clean(a){',read('width104.js')+'function clean(a){')
    t=replace(t,"let sig=s.face.join(',')+'/'+split","let sig=s.face.join(',')+'/'+s.side104+'/'+split")
    start=t.index('pos.set(base);',t.index('function updateMesh(s)'))
    t=t[:start]+'sculpt104(pos,s);'+t[t.index('attr.needsUpdate=true;',start):]
    t=replace(t,'if(group!==2)s.face=state.face.slice();',"if(group!==2){s.face=state.face.slice();s.side104=state.side104}")
    t=replace(t,'function refresh(){let o=',read('width104-ui.js')+'function refresh(){syncWidth104();let o=')
    t=replace(t,"if(group===2)state.face=[0,0,0,0];","if(group===2){state.face=[0,0,0,0];state.side104=0}")
    # The original normal smoother propagates several edges past the moved
    # vertices. Keep original offsets where the exterior did not move.
    start=t.index(' for(let k=0;k<body.length;k+=3)',t.index('function headBuild('))
    end=t.index(' for(let i=0;i<v.length;i+=3){let blend=',start)
    t=t[:start]+' function normals104(v,nrm){\n'+t[start:end]+""" }
 normals104(v,nrm);
 if(s.side104){
  const original=new Float32Array(v.length),prior=new Float64Array(v.length);
  sculpt104(original,s,0);
  normals104(original,prior);
  for(let i=0;i<v.length;i+=3)if(original[i]===v[i]){
   nrm[i]=prior[i];nrm[i+1]=prior[i+1];nrm[i+2]=prior[i+2];
  }
 }
"""+t[end:]
    t=replace(t,"function fullFiles04(s,out){let files={},txt=fflate.strToU8;let info=[];",
        """function fullFiles04(s,out){let files={},txt=fflate.strToU8;let info=[];
 if(s.side104)info.push('V10.4 头壳每侧最多外移 '+s.side104+' mm。请使用同一包内的前后壳，旧版读取草稿时不会应用加宽。');""")
    return t

def build(root):
    with tempfile.TemporaryDirectory() as tmp:
        first=Path(tmp)
        shutil.copyfile(src.parent/'V9.1-UI.css',first/'V9.1-UI.css')
        shutil.copytree(src,first/'dj054',ignore=shutil.ignore_patterns('__pycache__','*.stl','node_modules','.git'))
        subprocess.run([sys.executable,'-B',str(first/'dj054/build-v103.py'),'--stage',str(root)],check=True)
    out=root/'dj054'
    for f in [*out.glob('*.mjs'),out/'app.js',out/'layout.html.in',out/'build.py',out/'regression92.py',
              out/'print-qa-panel.html',out/'print-qa-ui.js',out/'print-qa.css']:
        t=f.read_text(encoding='utf8')
        if f.name not in ('app.js','layout.html.in'):
            t=t.replace('V10.3','V10.4').replace('10.3-preview','10.4-preview')
        if f.name=='build.py':
            t=t.replace('V10.4 佩戴净空试算','V10.4 头壳侧宽试配')
        if f.name=='app.js':t=model(t)
        if f.name=='layout.html.in':
            t=replace(t,'<div id="facebar" class="between" hidden><span>只调整脸颊和下巴</span></div>',read('width104-panel.html'))
        if f.name=='print-qa-panel.html':
            t="""<div class="w104-print"><span>头壳侧宽 · <b id="w104-current">原宽</b></span><button id="w104-edit" type="button">调整侧宽</button></div>
"""+t
        if f.name=='print-qa.css':t+='\n'+read('width104.css')
        if f.name=='print-qa-ui.js':
            t=replace(t,'options={smooth:',"options={side104:state.side104??0,smooth:")
            t=replace(t,'const lines=[mode+',"""const lines=[options.side104?'每侧最多外移 '+options.side104+' mm · 请成套使用前后壳':'头壳原宽',mode+""")
            t=replace(t,"download('DJ054-'+key+'.stl'", "download('DJ054-'+(options.side104?'W'+options.side104+'-':'')+key+'.stl'")
            t=replace(t,"download('DJ054-fit.zip'", "download(options.side104?'DJ054-W'+options.side104+'-fit.zip':'DJ054-fit.zip'")
        if f.name in ('closed-check.mjs','viewport-check.mjs'):
            t=replace(t,'return {refineFace04,nv' if f.name=='closed-check.mjs' else 'return {portGap,portOffset',
                'return {sculpt104,refineFace04,nv' if f.name=='closed-check.mjs' else 'return {sculpt104,portGap,portOffset')
            anchor=' const before=model.pos.slice();' if f.name=='closed-check.mjs' else "console.log('gap',model.portGap(s).mm);"
            t=replace(t,anchor,"if(process.env.QA_WIDTH){s.side104=+process.env.QA_WIDTH;model.sculpt104(model.pos,s)}\n"+anchor)
        if f.name=='startup-check.mjs':
            t=replace(t,"const morph=section('function updateMesh(s)'","const morph=section('function widen104(','function clean(a)')+section('function updateMesh(s)'")
            t=t.replace('model.updateMesh({face:', 'model.updateMesh({side104:0,face:')
        if f.name=='download-check.mjs':
            t=replace(t,'return {headBuild,solidKernel04','return {pos,sculpt104,headBuild,solidKernel04')
            t=replace(t,'updateMesh(){}','updateMesh(s){model.sculpt104(model.pos,s)}')
            t=replace(t,'report.settings,{smooth:true','report.settings,{side104:0,smooth:true')
            t+=read('width104-download.js')
        if f.name=='integration-check.mjs':
            t=replace(t,"$('views').children[4].onclick();",read('width104-controls.js')+"$('views').children[4].onclick();")
        f.write_bytes(t.encode('utf8'))
    subprocess.run([sys.executable,'-B',str(out/'build.py')],check=True)
    shutil.copyfile(root/'V10.4-Preview.html',src.parent/'V10.4-Preview.html')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--stage',type=Path)
    stage=p.parse_args().stage
    if stage:build(stage.resolve())
    else:
        with tempfile.TemporaryDirectory() as tmp:build(Path(tmp)/'src')
