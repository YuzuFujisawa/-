"""Isolate the V10 experiment in a fresh staging tree.
python -B dj054/build-v10.py [--stage /new/path]
The regular V9.2 builder, its sources, old HTML and production stay untouched.
"""
from pathlib import Path
import argparse, shutil, subprocess, sys, tempfile

src=Path(__file__).resolve().parent
def replace(s,old,new):
    if s.count(old)!=1:raise RuntimeError('V9.2 anchor missing or ambiguous: '+old[:64])
    return s.replace(old,new)

def build(root):
    out=root/'dj054'
    out.mkdir(parents=True,exist_ok=False)
    shutil.copyfile(src.parent/'V9.1-UI.css',root/'V9.1-UI.css')
    for f in src.iterdir():
        if f.is_file() and f.suffix in ('.js','.mjs','.css','.html','.in','.py'):
            shutil.copyfile(f,out/f.name)
    a=(src/'app.js').read_text()
    a=a[:a.index(' // Adjacent patches reuse')]+(src/'nasal-grid10.js').read_text()+a[a.index(' // Retriangulate only'):]
    a=replace(a,'function refineFace04(v,s){','function refineFace04(v,s,detail=true){')
    a=replace(a,'spec(s),N=3,weight','spec(s),N=detail?6:3,weight')
    a=replace(a,'segments:N,maxOffset','segments:3,fineQuads,maxOffset')
    a=replace(a,'lower=reinforce,insertBack=false){','lower=reinforce,insertBack=false,detail=true){')
    a=replace(a,'smooth?refineFace04(v,s):null','smooth?refineFace04(v,s,detail):null')
    a=replace(a,'const y=v[i+1];v[i+1]+=shift[i/3];',"""const y=v[i+1];v[i+1]+=shift[i/3];
  if(!Number.isFinite(v[i+1])||v[i+1]<y||v[i+1]>rear||v[i+1]-y>limit+.00001)throw Error('口腔背面补厚位移异常');""")
    (out/'app.js').write_text(a)
    panel=out/'print-qa-panel.html'
    first,rest=panel.read_text().split('\n',1)
    panel.write_text(first+"""
<label class="printQA-surface"><input id="printQA-detail" type="checkbox" checked style="width:22px;height:22px;flex:none;accent-color:var(--a)">V10 鼻尖局部细分（试验）</label>
<p style="margin:0 0 10px">仅在开启光顺时生效。关闭局部细分可对照 V9.2。仅调整打印网格，生成时间和面数可能增加。</p>
"""+rest)
    ui=(src/'print-qa-ui.js').read_text()
    ui=replace(ui,"version:9,build:'9.2'","version:10,build:'10.0-preview'")
    ui=replace(ui,"settings:{insertBack:!!$('printQA-insert').checked,","settings:{...options,")
    ui=replace(ui,"function reportFor(","let options={};\nfunction reportFor(")
    ui=replace(ui,"$('printQA-insert').onchange=","$('printQA-detail').onchange=$('printQA-insert').onchange=")
    ui=replace(ui,"let success=false;", """let success=false;
 const checked=id=>!!$('printQA-'+id).checked;
 options={smooth:checked('smooth'),nose:checked('nose'),chin:checked('chin'),insertBack:checked('insert'),detail:checked('detail')};""")
    ui=replace(ui,"$('printQA-smooth').checked,$('printQA-nose').checked,$('printQA-chin').checked,$('printQA-insert').checked","options.smooth,options.nose,options.chin,options.insertBack,options.detail")
    ui=replace(ui,"  if(p.shell&&w.regions){","""  if(!p.shell&&w.insertOpposing){
   const a=w.insertOpposing;
   lines.push('近对向抽样 '+a.count+' 点，低于 2.50 mm 的有 '+a.low+' 点。仅供定位，不用于强度判定。');
   if(a.count)lines.push('近对向最短 '+fmt(a.min)+' mm，起点 XYZ 为 '+a.origin.map(x=>fmt(x,2)).join(' / ')+' mm。');
  }
  if(p.shell&&w.regions){""")
    ui=replace(ui,'  if(out.smoothing)row(','''  if(out.smoothing&&options.detail)row('鼻尖局部细分',['细分为 6 × 6 的曲面块共 '+out.smoothing.fineQuads+' 块。请结合实际切片复核。'],'good');
  if(out.smoothing)row(''')
    (out/'print-qa-ui.js').write_text(ui)
    wall=(src/'print-wall.js').read_text()
    wall=replace(wall,' let thinSharedVertex=0;',""" const insertOpposing=options.part==='insert'?{count:0,low:0,min:null,origin:null}:undefined;
 let thinSharedVertex=0;""")
    wall=replace(wall,'    regions?.count(','''    if(insertOpposing&&alignment>=.95){
     const a=insertOpposing;
     a.count++;
     if(h.distance<2.5)a.low++;
     if(a.min===null||h.distance<a.min){a.min=h.distance;a.origin=p}
    }
    regions?.count(''')
    wall=replace(wall,'return {regions:regions?.rows','return {insertOpposing,regions:regions?.rows')
    (out/'print-wall.js').write_text(wall)
    for file in [*out.glob('*.mjs'),out/'build.py',out/'regression92.py']:
        text=file.read_text().replace('V9.2-Preview.html','V10-Preview.html')
        if file.name=='build.py':
            text=replace(text,'page=apply_mobile(page,root)',"""page=apply_mobile(page,root)
page=page.replace('V9.2 口腔试验','V10 鼻尖细分试验').replace('V9.2 试验','V10 试验').replace('STL 打印中心 V9.2','STL 打印中心 V10')""")
        if file.name=='download-check.mjs':
            text=replace(text,"$('printQA-chin').checked=true;","$('printQA-detail').checked=true;$('printQA-chin').checked=true;")
            text=replace(text,"assert.equal(report.version,9);","assert.equal(report.version,10);")
            text=replace(text,"assert.equal(report.build,'9.2');","""assert.equal(report.build,'10.0-preview');
assert.deepEqual(report.settings,{smooth:true,nose:true,chin:true,insertBack:false,detail:true,shellTarget:3,samplesPerPart:8000});
assert(report.results.smoothing.fineQuads>0);""")
            text=replace(text,'assert(check.settings.insertBack',"""const r=check.results.parts.insert.result.wall.insertOpposing;
 assert(r.count>0&&r.min>0&&r.origin.length===3);
 assert(check.settings.insertBack""")
        if file.name=='closed-check.mjs':
            text=replace(text,'reinforce,reinforce,extra);',"reinforce,reinforce,extra,process.env.QA_V92!=='1');")
        if file.name=='integration-check.mjs':
            text=replace(text,"['chin','insert','smooth','nose']","['chin','insert','smooth','nose','detail']")
        file.write_text(text)
    subprocess.run([sys.executable,'-B',str(out/'build.py')],check=True)
    shutil.copyfile(root/'V10-Preview.html',src.parent/'V10-Preview.html')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--stage',type=Path)
    stage=p.parse_args().stage
    if stage:
        stage.mkdir(parents=True,exist_ok=False)
        build(stage.resolve())
    else:
        with tempfile.TemporaryDirectory() as tmp:build(Path(tmp))
