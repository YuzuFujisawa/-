"""Compare actual binary STL nose region on V8.2 and V9, not design parameters.
blender -b -P dj054/v9-nose-verify.py -- <V82 STL directory> <V9 STL directory>
"""
import sys, numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
old,new=map(Path,sys.argv[sys.argv.index('--')+1:][:2])
def read(p):
    return np.fromfile(p,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v'].astype(float)
def bvh(t):
    return BVHTree.FromPolygons(t.reshape(-1,3).tolist(),np.arange(len(t)*3).reshape(-1,3).tolist(),all_triangles=True)
weights=np.array([[i,j,12-i-j] for i in range(13) for j in range(13-i)])/12
def inspect(p):
    v=read(p);cent=v.mean(1)
    n=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]);n/=np.linalg.norm(n,axis=1)[:,None]
    outer=v[(abs(cent[:,0])<29)&(cent[:,1]<-75)&(cent[:,2]>-115)&(cent[:,2]<-53)&(n[:,1]<-.1)]
    inner=v[(abs(cent[:,0])<14)&(cent[:,1]<-98)&(cent[:,2]>-101)&(cent[:,2]<-69)&(n[:,1]>.15)]
    tree=bvh(outer);pts=(weights@inner).reshape(-1,3)
    ds=np.array([tree.find_nearest(Vector(pt))[3] for pt in pts])
    surf=bvh(v[(abs(cent[:,0])<40)&(cent[:,2]>-150)&(cent[:,2]<-50)&(cent[:,1]<-60)])
    return ds,surf,len(inner)
for prefix in ['60-4-flat','60-0-extreme']:
    da,a,na=inspect(old/(prefix+'-front.stl'))
    db,b,nb=inspect(new/(prefix+'-front.stl'))
    print(prefix,'V8.2',na,len(da),float(da.min()),int((da<3).sum()),'V9',nb,len(db),float(db.min()),int((db<3).sum()),flush=True)
    diff=[];missing=0
    for x in np.arange(-30,30.01,.2):
        for t in np.arange(65,138.01,.2):
            point=Vector((float(x),-165,-float(t)));direction=Vector((0,1,0))
            r=a.ray_cast(point,direction,110)[3];s=b.ray_cast(point,direction,110)[3]
            if (r is None)!=(s is None):missing+=1
            elif r is not None:diff.append(abs(r-s))
    print('exterior first hit',prefix,'paired',len(diff),'hit state mismatch',missing,'max delta mm',max(diff),'>0.001 mm',sum(x>.001 for x in diff),flush=True)
    # Diagnostic measured independently; flag exterior deviations rather than suppressing.
    assert missing==0 and max(diff)<.001
