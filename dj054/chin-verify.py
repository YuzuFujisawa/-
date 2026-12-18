"""Inspect the actual STL using Blender. Run with -- old.stl new.stl.
Paired outward/inner normals distinguish broad walls from corner hits.
No short hit is suppressed in the ordinary print preflight.
"""
import sys
from pathlib import Path
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector

def load(path):
    raw=np.fromfile(path,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])
    assert len(raw)==int.from_bytes(Path(path).read_bytes()[80:84],'little')
    v=raw['v'].astype(float)
    n=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
    n/=np.linalg.norm(n,axis=1)[:,None]
    tree=BVHTree.FromPolygons(v.reshape(-1,3).tolist(),np.arange(len(v)*3).reshape(-1,3).tolist(),all_triangles=True)
    return v,n,tree

def inspect(path):
    v,n,tree=load(path)
    c=v.mean(1)
    x,y,z=c.T
    # Identical front-facing envelope across versions, including the underside.
    select=(abs(x)<57)&(y<-57)&(z<-88)&(z>-150)
    hits=[]; tilted=[]; near=[]
    for i in np.flatnonzero(select):
        d=Vector(-n[i])
        pt,no,j,t=tree.ray_cast(Vector(c[i])+d*.0001,d,9)
        if pt is None or j==i or d.dot(no)<.5:continue
        if d.dot(no)<.95:
            tilted.append(t+.0001)
            continue
        hits.append(t+.0001)
        if z[i]<-126 and (abs(x[i])>30 or y[i]>-82):near.append(t+.0001)
    def stats(values):
        return dict(n=len(values),below3=sum(a<3 for a in values),minimum=round(min(values),5) if values else None)
    print(Path(path).name,'opposing',stats(hits),'inclined',stats(tilted),'lower chin subset',stats(near),flush=True)
    return tree

old,new=sys.argv[sys.argv.index('--')+1:][:2]
a,b=inspect(old),inspect(new)
for direction in [(0,1,0),(0,0,1)]:
    d=Vector(direction)
    count=missing=0;worst=0;changed=[]
    for x in np.arange(-56,56.01,.4):
        for t in np.arange(60,156.01,.4):
            o=Vector((x,-180,-t) if d.y else (x,-t,-190))
            r=a.ray_cast(o,d,160)[3];s=b.ray_cast(o,d,160)[3]
            if (r is None)!=(s is None):missing+=1
            elif r is not None:
                count+=1
                worst=max(worst,abs(r-s))
                if abs(r-s)>.001:changed.append([*(o+d*r),*(o+d*s)])
    if changed:print('changed',len(changed),'bounds',np.min(changed,0),np.max(changed,0),flush=True)
    print('First surface',direction,'paired',count,'changed hit status',missing,'max depth delta',worst,flush=True)
