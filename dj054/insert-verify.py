"""Blender -b -P dj054/insert-verify.py -- baseline_dir candidate_dir
Measure actual STL, including the assembled front and underside silhouettes.
"""
import sys
from pathlib import Path
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def load(f):
    v=np.fromfile(f,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v'].astype(float)
    assert len(v)==int.from_bytes(f.read_bytes()[80:84],'little')
    n=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
    assert np.all(np.linalg.norm(n,axis=1)>0)
    n/=np.linalg.norm(n,axis=1)[:,None]
    tree=BVHTree.FromPolygons(v.reshape(-1,3).tolist(),np.arange(len(v)*3).reshape(-1,3).tolist(),all_triangles=True)
    return v,n,tree

def thickness(data):
    v,n,tree=data
    hits=[]
    for i,p in enumerate(v.mean(1)):
        d=Vector(-n[i])
        pt,no,j,t=tree.ray_cast(Vector(p)+d*.0001,d,9)
        if pt is not None and i!=j and d.dot(no)>=.95:
            hits.append((t+.0001,i))
    t,i=min(hits)
    print('opposing',len(hits),'min',round(t,5),'below 2.5',sum(a<2.5 for a,_ in hits),
          'at',v[i].mean(0).round(3),'rear Y max',v[:,:,1].max(),flush=True)
    return t

def compare(a,b,axis,step=.2):
    d=Vector(axis)
    def cast(trees,o):
        return min((r for tree in trees if (r:=tree.ray_cast(o,d,200)[3]) is not None),default=None)
    changes=[];pairs=misses=0
    for x in np.arange(-31,31.001,step):
        for t in np.arange(-139,-79.999,step):
            o=Vector((x,-180,t) if d.y else (x,t,-190))
            r,s=cast(a,o),cast(b,o)
            if (r is None)!=(s is None):misses+=1
            elif r is not None:
                pairs+=1
                if abs(r-s)>.001:changes.append([abs(r-s),x,t,r,s])
    print('direction',axis,'pairs',pairs,'hit mismatches',misses,'changed',len(changes),
          'worst',np.round(max(changes,default=[0]),5),flush=True)
    if changes:print('changed bounds',np.min(changes,0).round(4),np.max(changes,0).round(4))
    return misses,len(changes)

if __name__=='__main__':
    old,new=map(Path,sys.argv[sys.argv.index('--')+1:][:2])
    for name in ('open','flat','fangs'):
        print(name,flush=True)
        a,b=[load(d/(name+'-insert.stl')) for d in (old,new)]
        before,after=thickness(a),thickness(b)
        assert after>before and b[0][:,:,1].max()<=a[0][:,:,1].max()+1e-5
        assert compare([a[2]],[b[2]],(0,1,0))==(0,0)
        if name=='flat':
            faces=[load(d/'flat-front.stl')[2] for d in (old,new)]
            for axis in [(0,1,0),(0,0,1)]:
                assert compare([faces[0],a[2]],[faces[1],b[2]],axis)==(0,0)
