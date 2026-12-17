"""Regenerate the mobile editor without overwriting app.js or server settings."""
from pathlib import Path
import subprocess
w=Path(__file__).resolve().parent
page=w.parent/'DJ054.html'
assets=w/'layout.html.in'
brand='蘑菇莎捏脸屋'
if not assets.exists():
    prefix,tail=page.read_text().rsplit('<script>',1)
    assert 'id="oralSet"' in prefix and 'function recipe53' in tail
    prefix=prefix.replace('蘑菇莎捏脸屋','@@studio@@').replace('大酱','@@studio@@')
    prefix=prefix.replace('<button>正常牙</button>','<button>平牙排</button>')
    prefix=prefix.replace('</style>', '''header strong{white-space:nowrap;flex-shrink:0}
@media(max-width:480px){header small{display:none}header strong{font-size:clamp(13px,4vw,16px);letter-spacing:0;margin:0 2px}header button{white-space:nowrap}}
@media(max-width:355px){header svg{display:none}header button{padding-inline:4px}}
</style>''',1)
    assert '<strong>@@studio@@</strong>' in prefix
    assets.write_text(prefix)
js=(w/'app.js').read_text()
subprocess.run(['node','--check',str(w/'app.js')],check=True)
s=assets.read_text().replace('@@studio@@',brand)+'<script>'+js+'</script></body></html>'
assert '<title>'+brand in s and '<strong>'+brand+'</strong>' in s
assert '牙缝间距' not in s and '六颗平头' not in s and '连续平齿排' in s
staged=page.with_suffix('.next');staged.write_text(s);staged.replace(page)
