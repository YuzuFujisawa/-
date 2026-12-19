"""Build a standalone V10.5 without rewriting any prior preview."""
import argparse, os, runpy, shutil, subprocess, sys, tempfile
from pathlib import Path

src=Path(__file__).resolve().parent
os.environ['PYTHONUTF8']='1'
replace=runpy.run_path(str(src/'build-v10.py'))['replace']

def read(name):
    return (src/name).read_text(encoding='utf8')

def wall(t):
    t=replace(t,"'鼻下及口周','其余前脸'", "'鼻下及口周','下巴附近','颈口附近','其余前脸'")
    t=replace(t,"  if(y<-17&&near", """  if(z<=-65&&Math.abs(Math.hypot(x/79,(y-36)/85)-1)<.09)return '颈口附近';
  if(t>=120&&y<-50&&x<=60)return '下巴附近';
  if(y<-17&&near""")
    t=replace(t,'return {rows,count};','return {rows,count,locate};')
    t=replace(t,'function measure(vertices,',read('section105.js')+read('wall105.js')+'function measure(vertices,')
    t=replace(t,' return {fitSamples,insertOpposing,',""" const review=regions?review105(thin,normal,ray,regions.locate,target-comparisonTolerance,{vertices,faces,order,nodes,normal}):undefined;
 return {review,fitSamples,insertOpposing,""")
    t=replace(t,' let fitSamples;', ' let fitSamples,positions;')
    t=replace(t,'  fitSamples=sampleFit103({vertices,faces,order,nodes,ray},rings103(options.fit).samples);',"""  const sample=fit=>sampleFit103({vertices,faces,order,nodes,ray},rings103(fit).samples);
  if(options.fit.compare105){
   positions={};
   for(const dy of positions105(options.fit))positions[dy]=sample({...options.fit,dy});
  }else fitSamples=sample(options.fit);""")
    t=replace(t,'return {review,fitSamples,','return {positions105:positions,review,fitSamples,')
    return read('fit105.js')+t

def ui(t):
    t=replace(t,'function changeFit103(){',read('fit105-ui.js')+'function changeFit103(){')
    t=replace(t,".textContent=readFit103().width", ".textContent=read105().width")
    t=replace(t,'fitWidth.oninput=','pad105.oninput=fitWidth.oninput=')
    t=replace(t,"fitWidth.value=fitLength.value='';","pad105.value=fitWidth.value=fitLength.value='';")
    t=replace(t," showFit103(result.fit);", " showFit103(result.fit);show105(result.fit);")
    t=replace(t,"   lines.push('分区复核",read('wall105-ui.js')+"   lines.push('分区复核")
    t=t[:t.index('function analyze(')]+read('worker105.js')+read('section105-ui.js')+t[t.index('function row('):]
    t=replace(t,' list.append(card);\n}', ' list.append(card);return card;\n}')
    t=replace(t,'  row(PrintPreflight.LABELS[key],lines,', '  const card=row(PrintPreflight.LABELS[key],lines,')
    t=replace(t,"p.warning?'warn':'good');","p.warning?'warn':'good');\n  if(p.shell)sections105(card,w.review.sections);")
    a=t.index('  fitSettings=readFit103();')
    b=t.index('  const groove=',a)
    return t[:a]+"""  fitSettings=read105();
  const s=clean(state);
  msg.textContent='准备生成前后壳…';
  const {out,result}=await generate105(s,options,fitSettings,phase=>{msg.textContent=phase});
  if(result.fit.positions.some(r=>r.crossings||r.below20||r.afterLining<0))result.warning=true;
"""+t[b:]

def harness(f,t):
    a=t.index('class WorkerMock{')
    b=t.index('\n}',a)+2
    t=t[:a]+read('worker105-harness.js')+t[b:]
    if f.name=='print-qa-ui-test.mjs':
        t=replace(t,'vm.runInNewContext(ui,context);',read('worker105-fixture.js')+'vm.runInNewContext(ui,context);')
        t=replace(t,'assert.equal(reports,3);',"""assert.equal(reports,3);
fail=false;blocked=false;
const pending=$('run4').onclick();
assert(!$('stop105').hidden&&!$('stop105').disabled);
$('stop105').onclick();await pending;
assert.match($('msg4').textContent,/取消/);
assert($('stop105').hidden&&$('get4').hidden&&$('printQA-exports').hidden);
assert(!context.working4&&urls.size===0);
$('pad105').value='-1';$('pad105').oninput();await $('run4').onclick();
assert.match($('msg4').textContent,/内衬/);
assert($('get4').hidden);""")
    else:
        t=replace(t,"assert(!JSON.stringify(report).includes('fitSamples'));","""assert(!JSON.stringify(report).includes('fitSamples'));
assert(!JSON.stringify(report).includes('positions105'));
assert.equal(fit.liningMm,null);
assert.deepEqual(fit.positions.map(r=>r.offsetY),[-5,0,5]);
assert.equal(fit.positions[1].minimum,fit.worst.distance);
assert(fit.positions[0].below20>0&&fit.positions[0].minimum<18);
assert.equal(urls.size,0);""")
        t=replace(t," $('fit103-dy').value='-10';"," $('pad105').value='12,5';$('pad105').oninput();\n $('fit103-dy').value='-10';")
        t=replace(t,' assert.equal(check.results.fit.offsetY,-10);',""" assert.equal(check.results.fit.offsetY,-10);
 assert.deepEqual(check.results.fit.positions.map(r=>r.offsetY),[-10,-5,0,5]);
 assert.equal(check.results.fit.liningMm,12.5);
 assert.equal(check.results.fit.positions[0].afterLining,check.results.fit.worst.distance-12.5);""")
    return t

def adapt(f,t):
    if f.name=='print-wall.js':return wall(t)
    if f.name=='build.py':
        t=t.replace('V10.5 头壳侧宽试配','V10.5 壁厚复核与试配')
        t=replace(t,'from mobile92 import apply_mobile',read('worker105-build.py')+'from mobile92 import apply_mobile')
    if f.name=='boot.js':
        t=replace(t,' src.remove();',""" if(!['studio-three','studio-compress','studio-model-data','studio-print-core'].includes(id))src.remove();""")
    if f.name=='print-qa-ui.js':return ui(t)
    if f.name=='print-qa.css':return t+'\n'+read('fit105.css')
    if f.name=='print-qa-panel.html':
        t=replace(t,'<div class="w104-print">','<button id="stop105" type="button" hidden>取消本次运算</button>\n<div class="w104-print">')
        t=replace(t,' <label for="fit103-dy">',''' <label for="pad105">单侧内衬受压厚度 · mm</label>
 <input id="pad105" type="text" inputmode="decimal" maxlength="8" placeholder="选填" autocomplete="off">
 <label for="fit103-dy">''')
        t=t.replace('恢复 58 cm 模拟和基准位置','重置尺寸、内衬和位置')
    if f.name in ('download-check.mjs','print-qa-ui-test.mjs'):
        return harness(f,t)
    return t

def build(root):
    with tempfile.TemporaryDirectory() as tmp:
        first=Path(tmp)
        shutil.copyfile(src.parent/'V9.1-UI.css',first/'V9.1-UI.css')
        shutil.copytree(src,first/'dj054',ignore=shutil.ignore_patterns('__pycache__','*.stl','node_modules','.git'))
        subprocess.run([sys.executable,'-B',str(first/'dj054/build-v104.py'),'--stage',str(root)],check=True)
    out=root/'dj054'
    for f in [*out.glob('*.mjs'),out/'app.js',out/'build.py',out/'regression92.py',out/'boot.js',
              out/'print-wall.js',out/'print-qa-panel.html',out/'print-qa-ui.js',out/'print-qa.css']:
        t=f.read_text(encoding='utf8').replace('V10.4','V10.5').replace('10.4-preview','10.5-preview')
        f.write_bytes(adapt(f,t).encode('utf8'))
    subprocess.run([sys.executable,'-B',str(out/'build.py')],check=True)
    shutil.copyfile(root/'V10.5-Preview.html',src.parent/'V10.5-Preview.html')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--stage',type=Path)
    stage=p.parse_args().stage
    if stage:build(stage.resolve())
    else:
        with tempfile.TemporaryDirectory() as tmp:build(Path(tmp)/'src')
