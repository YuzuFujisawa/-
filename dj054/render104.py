"""Blender -- original parts, width matrix directory, render directory."""
from pathlib import Path
import sys
source=Path(__file__).with_name('render102.py')
setup=source.read_text(encoding='utf8').split('for label,folder in')[0]
exec(compile(setup.replace("id=='1'","id in ('1','extreme')"),str(source),'exec'))
for label,folder in [('original',full),('W4',lite/'4'),('W8',lite/'8')]:
    load(folder,'extreme')
    render(label+'-front',338,(0,15,2),(0,-600,0),960,960)
    render(label+'-side',338,(0,20,2),(600,0,0),960,960)
    render(label+'-temple',146,(100,20,-32),(550,-260,40),1024,900)
    render(label+'-angle',338,(0,20,2),(350,-500,30),960,960)
(out/'index.html').write_bytes(Path(__file__).with_name('width104-compare.html').read_bytes())
