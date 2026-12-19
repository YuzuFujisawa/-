"""Run the two V10.1 temporary Node harnesses portably under Windows.
python -X utf8 dj054/verify102.py brow-source101|neck-download101 STAGED_DJ054 TARGET
"""
import sys,tempfile
from pathlib import Path
from functools import partial
name,stage,target=sys.argv[1:]
assert name in ('brow-source101','neck-download101')
file=Path(__file__).with_name(name+'.py')
source=file.read_text(encoding='utf8')
if sys.platform=='win32':
    assert sys.version_info>=(3,12)
    source=source.replace('from tempfile import NamedTemporaryFile','')
sys.argv=[str(file),stage,target]
exec(compile(source,str(file),'exec'),{'__file__':str(file),'__name__':'__main__',
    'NamedTemporaryFile':partial(tempfile.NamedTemporaryFile,delete_on_close=False,encoding='utf8')})
