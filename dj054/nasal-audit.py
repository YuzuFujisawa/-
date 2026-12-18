"""Compare exported nasal region samples, not a certified global minimum.
blender -b -t 2 --python-exit-code 1 -P dj054/nasal-audit.py -- old_dir new_dir 1 extreme flat
"""
from pathlib import Path
import sys,runpy
import numpy as np
from mathutils import Vector
load=runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))['load']
old,new,*cases=sys.argv[sys.argv.index('--')+1:]
def measure(data,other):
    v,n,tree=data
    c=v.mean(1)
    x,y,z=c.T
    active=(np.abs(x)<18)&(y<-65)&(z<-57)&(z>-100)
    pts=np.vstack((c[active],np.unique(v[active].reshape(-1,3),axis=0)))
    nearest=[other[2].find_nearest(Vector(pt))[3] for pt in pts]
    wall=[]
    candidates=np.flatnonzero(active&(n[:,1]<-.5))
    for i in candidates:
        d=Vector(-n[i])
        q,no,j,t=tree.ray_cast(Vector(c[i])+d*.0001,d,9)
        if q is not None and i!=j and d.dot(no)>=.95:
            wall.append((t+.0001,i))
    m,k=min(wall)
    print('points',len(pts),'max-nearest',round(max(nearest),6),
          'opposing',len(wall),'of',len(candidates),'min-mm',round(m,6),
          'at',c[k].round(3),'under3',sum(t<3 for t,_ in wall),flush=True)
    return m
for name in cases:
    print(name,flush=True)
    a,b=[load(Path(p)/(name+'-front.stl')) for p in (old,new)]
    measure(a,b)
    assert measure(b,a)>=3, 'investigate thin nasal walls'
