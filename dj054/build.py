"""Build the mobile editor from the shared layout and app sources."""
from pathlib import Path
import subprocess,re,sys
preview=True # V9 branch: never overwrite formal DJ054 or the accepted V8.2 page
w=Path(__file__).resolve().parent
root=w.parent
layout=(w/'layout.html.in').read_text()
app=(w/'app.js').read_text()
assert '蘑菇莎捏脸屋' not in layout and '@@studio@@' in layout
assert '<button title="连续无齿缝，共用牙根">连续平牙</button>' in layout
subprocess.run(['node','--check',str(w/'app.js')],check=True)
css=(w/'ui-mobile.css').read_text()
ui=(w/'ui-mobile.js').read_text()
subprocess.run(['node','--check',str(w/'ui-mobile.js')],check=True)
layout=layout.replace('@@studio@@','蘑菇莎捏脸屋').replace('</style>','</style>\n<style id="studio-ui-style">\n'+css+'\n</style>',1)
# Print QA additions: use the same mesh for preflight and both download paths.
qa_css=(w/'print-qa.css').read_text()
qa_panel=(w/'print-qa-panel.html').read_text()
worker='\n'.join((w/name).read_text() for name in ('print-intersection.js','print-wall.js','print-stl.js'))
qa_core=(w/'print-preflight.js').read_text()
qa_ui=(w/'print-qa-ui.js').read_text()
for name in ('print-intersection.js','print-wall.js','print-stl.js','print-preflight.js','print-qa-ui.js'):
    subprocess.run(['node','--check',str(w/name)],check=True)
if preview:
    # Independent browser preview must not write to the production site's drafts.
    app=app.replace("const autosave='dj053:arch:1'", "const autosave='mogusha:v9-preview:1'")
    app=re.sub(r"localStorage.getItem\(autosave\)(?:\|\|localStorage.getItem\('[^']+'\))+", "localStorage.getItem(autosave)", app, count=1)
    assert "localStorage.getItem('dj051:teeth:1')" not in app
    layout=layout.replace('<small>DJ 05.4+</small>','<small>V9.1 薄壁试验</small>')
    assert "const autosave='mogusha:v9-preview:1'" in app
assert '</script' not in worker.lower()
assert '<button id="fullBuild">整壳</button>' in layout
layout=layout.replace('<button id="fullBuild">整壳</button>','<button id="fullBuild">打印</button>').replace('<h3>整壳 · 树脂试配</h3>','<h3>整壳 · STL 打印中心 V9.1</h3>').replace('生成整壳 STL</button>','生成并质检 STL</button>')
assert layout.count('<p id="msg4" role="status"></p>')==1
layout=layout.replace('<p id="msg4" role="status"></p>','<p id="msg4" role="status"></p>'+qa_panel).replace('</style>','</style>\n<style id="print-qa-style">'+qa_css+'</style>',1)
# Defer executable scripts until the status card has had an opportunity to paint.
boot=(w/'boot.js').read_text()
boot_css=(w/'boot.css').read_text()
subprocess.run(['node','--check',str(w/'boot.js')],check=True)
layout=layout.replace('</style>','</style>\n<style id="studio-boot-style">'+boot_css+'</style>',1)
layout=layout.replace('<div id="note">载入蘑菇莎捏脸屋母模…</div>', '<div id="note" hidden></div><div id="studioBoot" role="status" aria-live="polite"><p id="studioBootMessage">正在准备母模…</p><p id="studioBootHelp">如一直没有 3D 画面，请使用 Safari 或 Chrome 完整打开网页。</p><button type="button" id="studioBootRetry" hidden>重新载入</button></div>')
# Keep the established script order for diagnostics. Models and libraries are
# preserved byte-for-byte; inert blocks become executable in staged startup.
ids=iter(['studio-boot','studio-three','studio-compress','studio-model-data'])
def stage_script(m):
    id=next(ids)
    return '<script id="'+id+'"'+('' if id=='studio-boot' else ' type="text/plain"')+'>'+ (boot if id=='studio-boot' else m.group(1))+'</script>'
layout=re.sub(r'<script>([\s\S]*?)</script>',stage_script,layout)
# Move the large WASM payload out of parsed startup JavaScript.
wasm=re.search(r'const solidBytes="([A-Za-z0-9+/=]+)";',app)
assert wasm
app=app[:wasm.start()]+'const solidBytes=()=>document.getElementById("studio-wasm").textContent;'+app[wasm.end():]
app=app.replace('atob(solidBytes)','atob(solidBytes())')
def inert(id,code):
    assert '</script' not in code.lower()
    return '<script id="'+id+'" type="text/plain">'+code+'</script>'
page=layout+inert('studio-app',app)+inert('studio-ui-script',ui)+inert('printQA-worker-source',worker)+inert('studio-print-core',qa_core)+inert('studio-print-ui',qa_ui)+inert('studio-wasm',wasm.group(1))+'</body></html>'
assert '<title>蘑菇莎捏脸屋' in page
assert "连续平齿排 · 宽" in app and 'toothGauge' in app and '连续平齿' in app
# Apply only static mobile labels and CSS to the newly compiled preview.
from mobile92 import apply_mobile
page=apply_mobile(page,root)
out=root/'V9.2-Preview.html';tmp=out.with_suffix('.next');tmp.write_text(page);tmp.replace(out)
print(f'Built {out.name}: {out.stat().st_size} bytes')
