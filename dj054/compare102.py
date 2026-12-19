"""Compare directed STL facets with multiplicity, separately inside/outside the neck.
python dj054/compare102.py V10_DIR V101_DIR V102_DIR 1 extreme custom flat open fangs mixed reverse positive
"""
from pathlib import Path
import sys
import numpy as np

def facets(path,local):
    data=np.fromfile(path,offset=84,dtype=[('n','<f4',3),('v','<f4',(3,3)),('a','<u2')])
    assert path.stat().st_size==84+50*len(data)
    v=data['v'].astype(float)
    r=np.hypot(v[:,:,0]/79,(v[:,:,1]-36)/85)
    near=((abs(r-1)*79<=2)&(v[:,:,2]<-70.99)).any(axis=1)
    t=data['v'][near==local]
    # Sort by least cyclic rotation, never by a reflection.
    rows=[np.roll(t,k,axis=1).copy().view('>u4').reshape(-1,9) for k in range(3)]
    best=rows[0]
    for other in rows[1:]:
        idx=(best!=other).argmax(1)
        take=np.arange(len(idx)),idx
        use=other[take]<best[take]
        best[use]=other[use]
    return np.sort(best.view('V36').ravel())

old,previous,current=map(Path,sys.argv[1:4])
for case in sys.argv[4:]:
    for part in ('front','back','insert'):
        f=case+'-'+part+'.stl'
        if part=='insert':
            if any((d/f).exists() for d in (old,previous,current)):
                assert (old/f).read_bytes()==(previous/f).read_bytes()==(current/f).read_bytes()
                print(f,'byte identical')
            continue
        for local in (False,True):
            if case=='positive' and not local:continue # V10 export blocked
            a=facets((previous if local else old)/f,local)
            b=facets(current/f,local)
            print(f,'neck' if local else 'protected',len(a),len(b),np.array_equal(a,b),flush=True)
            assert np.array_equal(a,b),f
