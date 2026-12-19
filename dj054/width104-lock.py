"""Directed triangles near the protected features, including multiplicity."""
from pathlib import Path
import sys
import numpy as np

def zones(path):
    v=np.fromfile(path,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v']
    x,y,z=abs(v[:,:,0]),v[:,:,1],v[:,:,2]
    # Include each triangle touching the test region. Do not compare raw
    # facet order, which the kernel can change after splitting a new shell.
    for tag,m in [('neck',(abs(np.hypot(x/79,(y-36)/85)-1)*79<=2)&(z<-70.99)),
                  ('vents',(x<73)&(y>69)&(z<90)&(z>-70)),
                  ('face',(y<-70)&(z<0)),('centre',x<55)]:
        b=v[m.any(1)]
        k=np.lexsort((b[:,:,2],b[:,:,1],b[:,:,0]),axis=1)[:,0]
        yield tag,np.sort(b[np.arange(len(b))[:,None],(k[:,None]+np.arange(3))%3].copy().reshape(-1,9).view('V36').ravel())

a,b,*cases=sys.argv[1:]
for case in cases:
    for part in ['front','back','insert']:
        old,new=[Path(root)/(case+'-'+part+'.stl') for root in (a,b)]
        if part=='insert':
            if new.exists() or old.exists():
                assert old.read_bytes()==new.read_bytes()
                print(case,part,'identical')
            continue
        for (tag,base),(_,candidate) in zip(zones(old),zones(new)):
            if not len(base) and not len(candidate):continue
            if not np.array_equal(base,candidate):
                d=np.setdiff1d(base,candidate).view('f').reshape(-1,3)
                print(case,part,tag,len(base),len(d)//3,'removed',len(np.setdiff1d(candidate,base)),'added',
                      np.round(np.percentile(d,[0,100],axis=0),2).tolist() if len(d) else [])
                raise AssertionError(f'{case} {part} {tag} changed')
            else:print(case,part,tag,len(base),'exact')
