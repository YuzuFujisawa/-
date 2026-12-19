"""Stage the previous release in isolation and publish only V10.6-Preview.html."""
import argparse, os, runpy, shutil, subprocess, sys, tempfile
from pathlib import Path

src=Path(__file__).resolve().parent
os.environ['PYTHONUTF8']='1'
replace=runpy.run_path(str(src/'build-v10.py'))['replace']

def read(name):
    return (src/name).read_text(encoding='utf8')

def span(t,start,end,value):
    i=t.index(start)
    return t[:i]+value+t[t.index(end,i):]

def oral(t):
    t=replace(t,"function makeParts(s,quick=false){return adhesiveSet(s,quick,quick)}","""function oralOptions106(){
 return [$('printQA-chin').checked,$('printQA-insert').checked];
}
function makeParts(s,quick=false){return adhesiveSet(s,quick,quick,...oralOptions106())}""")
    t=replace(t,'s.dent,s.toothGauge||0])','s.dent,s.toothGauge||0,...oralOptions106()])')
    t=replace(t,'s.dent,s.toothGauge]);if(partSig','s.dent,s.toothGauge,...oralOptions106()]);if(partSig')
    t=replace(t,'function archMesh(s,m,F,quick=false){',read('dental106.js')+'function archMesh(s,m,F,quick=false){')
    t=replace(t,'const {a,h,bend,r}=m,A=a+2.1,H=h+2.1,d=m.d53;', 'const {a,d53:d}=m;')
    t=span(t,'  const rim=m.line(x)-m.span(x),end=smooth53','  const pts=[];',"""  const {roof,t0,s0,s1,rad,tb,tr,lip,edge,gauge}=toothStation106(m,x,u);
""")
    t=replace(t,'  const lip=4.24+.19*end,edge=3.98+.19*end;\n','')
    t=replace(t,'const tr=Math.min(rim+Math.min(.32,.1*exposed),tb-.35),run=tb-tr;', 'const run=tb-tr;')
    t=replace(t,'const {heel}=gaugeFit(m,d,x,tr,tb,t1,end,exposed,edge);','const {heel}=gauge;')
    t=span(t,'   const m=p.m,d=m.d53,x=s.oral===2?', 'ctx.fillStyle=gold;ctx.font=', '   const th=toothStation106(m,x).gauge;')
    t=span(t,'  const rim=m.line(x)-m.span(x),t1=rim+c.exposed;', "  $('fitInfo').textContent+=", '  const g=toothStation106(m,x).gauge;\n')
    t=replace(t,"let stats={plate:audit(p.plate)};", "const [wideRim,insertBack]=oralOptions106();let stats={wideRim,insertBack,plate:audit(p.plate)};")
    t=replace(t,'01 嘴周试片及内侧随形台阶；',"""台阶外圈 ${wideRim?3.25:1.9} mm · 口腔背面补厚${insertBack?'开':'关'}。01 嘴周试片及内侧随形台阶；""")
    return t

def reduce(t):
    t=replace(t,'penalty+8*bend','penalty+32*bend')
    t=replace(t,'pass<12&&left','pass<16&&left')
    t=replace(t,'for(const {p,i,to} of list){',"""// Recompute inexpensive neighbourhoods before allowing larger changes.
  const maxScore=.035+pass*.01;
  for(const {p,i,to,score} of list){
   if(score>maxScore)break;""")
    return replace(t,'if(!count)break;', 'if(!count){if(!list.length)break;continue}')

def adapt(f,t):
    if f.name=='app.js':
        t=t.replace("file:///var/minis/workspace/dj04/M.cjs", "process.cwd()+\"/M.cjs\"")
        t=oral(t)
        t=replace(t,read('reduce102.js').strip(),reduce(read('reduce102.js')).strip())
        t=replace(t,'function headBuild(',read('vent106.js')+'function headBuild(')
        t=replace(t,'vents.push(cut(hole,1,69,205))',"""
  if(row===0&&Math.abs(col)===2){
   const g=vent106(hole,{v,f:body},{v:w,f:body});
   audit(g);
   vents.push(verify(mesh(g.v,g.f),'下排通风孔双侧倒角'));
  }else vents.push(cut(hole,1,69,205))""")
        t=replace(t,'function fullFiles04(s,out){let files={},txt=fflate.strToU8;let info=[];',"""function fullFiles04(s,out,settings){let files={},txt=fflate.strToU8;let info=[];
 if(settings){
  files['print-settings.json']=txt(J({build:'10.6-preview',...settings}));
  info.push('台阶加宽与下巴补厚 '+(settings.chin?'开':'关')+' · 口腔背面补厚 '+(settings.insertBack?'开':'关')+' · 分区减面 '+(settings.reduce?'开':'关'));
 }""")
    if f.name=='reduce102.js':return reduce(t)
    if f.name=='print-qa-ui.js':
        t=replace(t,'fullFiles04(modelState,meshOutput)','fullFiles04(modelState,meshOutput,options)')
        t=replace(t,".onchange=()=>{if($('run4').disabled)",".onchange=()=>{if(typeof request==='function')request();if($('run4').disabled)")
    if f.name=='print-qa-panel.html':
        t=t.replace('仅用于张嘴时的整壳出件。','张嘴时同步整头和嘴部试件。')
    if f.name=='mobile92.py':t=replace(t,'下巴与口腔台阶补厚（仅整壳 STL）','下巴与口腔台阶补厚（同步嘴部试件）')
    if f.name=='build.py':t=t.replace('壁厚复核与试配','装配与切缘复核')
    if f.name=='integration-check.mjs':
        # fflate expects encoded ZIP text to belong to the same realm as its arrays.
        t=replace(t,'URLSearchParams,TextEncoder,TextDecoder',"""URLSearchParams,TextEncoder:class{
 encode(s){return vm.runInContext('Uint8Array',ctx).from(new TextEncoder().encode(s))}
},TextDecoder""")
        t+='\n'+read('dental106-check.js')
    if f.name=='download-check.mjs':
        t=replace(t,'reduction.before,294144','reduction.before,294888')
        t=replace(t,'reduction.after,250022','reduction.after,250654')
        t=replace(t,"assert(!zip['insert.stl']);","""assert(!zip['insert.stl']);
const config=JSON.parse(fflate.strFromU8(zip['print-settings.json']));
assert.equal(config.reduce,lite);
assert.equal(config.chin,true);
assert.equal(config.insertBack,false);
assert(!('fit' in config||'width' in config||'liningMm' in config));""")
    return t

def build(root):
    with tempfile.TemporaryDirectory() as tmp:
        first=Path(tmp)
        shutil.copyfile(src.parent/'V9.1-UI.css',first/'V9.1-UI.css')
        shutil.copytree(src,first/'dj054',ignore=shutil.ignore_patterns('__pycache__','*.stl','node_modules','.git'))
        subprocess.run([sys.executable,'-B',str(first/'dj054/build-v105.py'),'--stage',str(root)],check=True)
    out=root/'dj054'
    for f in [*out.glob('*.mjs'),out/'app.js',out/'build.py',out/'regression92.py',
              out/'reduce102.js',out/'mobile92.py',out/'print-qa-panel.html',out/'print-qa-ui.js']:
        t=f.read_text(encoding='utf8').replace('V10.5','V10.6').replace('10.5-preview','10.6-preview')
        f.write_bytes(adapt(f,t).encode('utf8'))
    subprocess.run([sys.executable,'-B',str(out/'build.py')],check=True)
    shutil.copyfile(root/'V10.6-Preview.html',src.parent/'V10.6-Preview.html')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--stage',type=Path)
    stage=p.parse_args().stage
    if stage:build(stage.resolve())
    else:
        with tempfile.TemporaryDirectory() as tmp:build(Path(tmp)/'src')
