"""Build the mobile editor from the shared layout and app sources."""
from pathlib import Path
import subprocess
w=Path(__file__).resolve().parent
root=w.parent
layout=(w/'layout.html.in').read_text()
app=(w/'app.js').read_text()
assert '蘑菇莎捏脸屋' not in layout and '@@studio@@' in layout
assert '<button title="连续无齿缝，共用牙根">连续平牙</button>' in layout
subprocess.run(['node','--check',str(w/'app.js')],check=True)
page=layout.replace('@@studio@@','蘑菇莎捏脸屋')+'<script>'+app+'</script></body></html>'
assert '<title>蘑菇莎捏脸屋' in page
assert "连续平齿排 · 宽" in app and 'toothGauge' in app and '连续平齿' in app
out=root/'DJ054.html';tmp=out.with_suffix('.next');tmp.write_text(page);tmp.replace(out)
print(f'Built {out.name}: {out.stat().st_size} bytes')
