"""Compare real STL exports with V9.2 and with nasal refinement switched off.
python3 dj054/compare10.py old_dir candidate_dir toggled_off_dir
"""
from pathlib import Path
from collections import Counter
import sys,struct

def triangles(path):
    data=path.read_bytes()
    count,=struct.unpack_from('<I',data,80)
    if len(data)!=84+count*50:raise ValueError(path)
    # Preserve vertex winding, all stored bits, facet normals and attributes.
    def key(t):
        a,b,c=t[12:24],t[24:36],t[36:48]
        return t[:12]+min(a+b+c,b+c+a,c+a+b)+t[48:]
    return Counter(key(data[i:i+50]) for i in range(84,len(data),50))

old,new,off=map(Path,sys.argv[1:])
for case in ('1','flat','extreme','open','fangs'):
    parts=['front','back']
    if case in ('open','flat','fangs'):parts.append('insert')
    for part in parts:
        name=f'{case}-{part}.stl'
        if (old/name).read_bytes()!=(off/name).read_bytes():raise ValueError('rollback '+name)
        print('byte-identical with detail off',name,flush=True)
        if part=='front':continue
        if triangles(old/name)!=triangles(new/name):raise ValueError('geometry changed '+name)
        print('same oriented facets with detail on',name,flush=True)
