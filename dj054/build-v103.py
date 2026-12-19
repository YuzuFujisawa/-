"""Build the standalone fit preview on an isolated copy of V10.2."""
import argparse, os, runpy, shutil, subprocess, sys, tempfile
from pathlib import Path

src=Path(__file__).resolve().parent
os.environ['PYTHONUTF8']='1'
replace=runpy.run_path(str(src/'build-v10.py'))['replace']

def read(name):
    return (src/name).read_text(encoding='utf8')

def build(root):
    with tempfile.TemporaryDirectory() as tmp:
        base=Path(tmp)
        shutil.copyfile(src.parent/'V9.1-UI.css',base/'V9.1-UI.css')
        shutil.copytree(src,base/'dj054',ignore=shutil.ignore_patterns('__pycache__','*.stl','node_modules','.git'))
        subprocess.run([sys.executable,'-B',str(base/'dj054/build-v102.py'),'--stage',str(root)],check=True)
    out=root/'dj054'
    for f in [*out.glob('*.mjs'),out/'build.py',out/'regression92.py',out/'print-wall.js',
              out/'print-qa-panel.html',out/'print-qa-ui.js',out/'print-qa.css']:
        t=f.read_text(encoding='utf8').replace('V10.2','V10.3').replace('10.2-preview','10.3-preview')
        if f.name=='build.py':
            t=t.replace('V10.3 颈口倒角试验','V10.3 佩戴净空试算')
        if f.name=='print-qa-panel.html':
            t=read('fit103-panel.html')+t.split('\n',1)[1]
            t=t.replace('V10.3 颈口两侧倒角','颈口两侧倒角')
        if f.name=='print-qa.css':
            t+='\n'+read('fit103.css')
        if f.name=='print-wall.js':
            t=read('fit103.js')+read('fit103-worker.js')+t
            t=replace(t,' return {insertOpposing,regions:',""" let fitSamples;
 if(options.fit){
  progress('试算截圈至实际 STL 表面的距离',.99);
  fitSamples=sampleFit103({vertices,faces,order,nodes,ray},rings103(options.fit).samples);
 }
 return {fitSamples,insertOpposing,regions:""")
        if f.name=='print-qa-ui.js':
            t=replace(t,'let options={};','let options={},fitSettings;\n'+read('fit103.js')+read('fit103-ui.js'))
            t=replace(t,'loops:e.data.loops','loops:e.data.loops,fit:e.data.fit')
            t=replace(t,'bytes:data,part:key','bytes:data,part:key,fit:fitSettings')
            t=replace(t,'  const next=','  fitSettings=readFit103();\n  const next=')
            t=replace(t,'  const groove=',"""  result.fit=clearance103(result.parts,fitSettings);
  if(result.fit.crossings||result.fit.below20)result.warning=true;
  const groove=""")
            t=replace(t,' for(const [key,p] of Object.entries(result.parts))',' showFit103(result.fit);\n for(const [key,p] of Object.entries(result.parts))')
            t=t.replace('基础检查无阻止项；壁厚抽样需复核','请复核净空试算和壁厚抽样')
            t=t.replace('壁厚抽样存在待复核读数；确认后可保存几何试件。','请复核佩戴净空和壁厚读数；确认后可保存几何试件。')
            t=replace(t,"if($('whole').open)msg.scrollIntoView", "if($('whole').open)(success?panel:msg).scrollIntoView")
        if f.name=='print-qa-ui-test.mjs':
            t=replace(t,"$('msg4').scrollIntoView=options=>{","""let reports=0;
$('printQA').scrollIntoView=options=>{
 assert.equal(options.block,'start');
 assert(!$('printQA').hidden&&!context.working4);
 reports++;verdicts++;
};
$('msg4').scrollIntoView=options=>{""")
            t=replace(t,'assert.equal(verdicts,5);','assert.equal(verdicts,5);assert.equal(reports,3);')
        if f.name=='download-check.mjs':
            t=replace(t,'assert(report.results.smoothing.fineQuads>0);',"""const fit=report.results.fit;
assert.equal(fit.mode,'580mm-simulation');
assert.equal(fit.points,6480);
assert.equal(fit.crossings,0);
assert.equal(fit.below20,0);
assert(fit.misses>0&&Math.abs(fit.worst.distance-21.46882)<.001);
assert(!JSON.stringify(report).includes('fitSamples'));
assert(report.results.smoothing.fineQuads>0);""")
            t=replace(t,"$('printQA-nose').checked=false;", """if(!lite){
 $('fit103-width').value='165';$('fit103-width').oninput();
 assert($('get4').hidden&&$('printQA-exports').hidden&&$('printQA-report').hidden&&!$('printQA-ack').checked);
 await $('run4').onclick();
 assert($('get4').hidden&&$('msg4').textContent.includes('同时填写'));
 $('fit103-default').onclick();
}
$('printQA-nose').checked=false;""")
            t=replace(t,"ctx.state.index=4;", """$('fit103-width').value='169.4';$('fit103-length').value='199.3';
 $('fit103-dy').value='-10';$('fit103-dy').oninput();
 ctx.state.index=4;""")
            t=replace(t,' const r=check.results.parts.insert',""" assert.equal(check.results.fit.mode,'diameters');
 assert.equal(check.results.fit.points,2160);
 assert.equal(check.results.fit.offsetY,-10);
 assert.equal(check.results.fit.worst.width,169.4);
 assert(check.results.fit.below20>0);
 const r=check.results.parts.insert""")
        f.write_bytes(t.encode('utf8'))
    subprocess.run([sys.executable,'-B',str(out/'build.py')],check=True)
    shutil.copyfile(root/'V10.3-Preview.html',src.parent/'V10.3-Preview.html')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--stage',type=Path)
    stage=p.parse_args().stage
    if stage:build(stage.resolve())
    else:
        with tempfile.TemporaryDirectory() as tmp:build(Path(tmp)/'src')
