# Assemble the same geometry sections used by the headless export checks.
def section105(start,end):
    i=app.index(start)
    return app[i:app.index(end,i+1)]
model105='\n'.join([
    section105('const dec=','const scene='),
    section105('const clamp=','// Highlight only contact lands'),
    section105('function audit(g)','let state='),
    section105('const variants=','// Section a selected tooth'),
    section105('const ManifoldLoader=','let kernel4='),
    'let kernel4=null;',
    section105('async function solidKernel04','async function build04')
])
assert model105.count('document.getElementById("studio-wasm").textContent')==1
model105=model105.replace('document.getElementById("studio-wasm").textContent','self.wasm105')
page=page.replace('</body></html>',inert('print105-model',model105)+'</body></html>')
assert page.count('id="print105-model"')==1
