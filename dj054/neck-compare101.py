"""Blender -- V10_PARTS V101_PARTS 1 extreme custom flat
Keep duplicates and orientation. A cyclic index shift is not a different facet.
"""
from pathlib import Path
import sys,numpy as np
from collections import Counter
def protected(path):
    data=np.fromfile(path,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])
    assert path.stat().st_size==84+50*len(data)
    v=data['v'].astype(float)
    # Test all triangles except those touching a 2 mm band around the
    # nominal neck perimeter, including its seam and underside.
    r=np.hypot(v[:,:,0]/79,(v[:,:,1]-36)/85)
    band=(abs(r-1)*79<=2)&(v[:,:,2]<-70.99)
    kept=data[~band.any(1)]
    def key(face):
        data=face['v'].tobytes()
        p,q,r=data[:12],data[12:24],data[24:]
        return min(p+q+r,q+r+p,r+p+q)
    return Counter(key(t) for t in kept)
from mathutils.bvhtree import BVHTree
from mathutils import Vector
def decode(c):
    return np.frombuffer(b''.join(c.elements()),np.float32).reshape(-1,3,3)
def deltas(v,w):
    tree=BVHTree.FromPolygons(w.reshape(-1,3).tolist(),np.arange(w.size//3).reshape(-1,3).tolist(),all_triangles=True)
    grid=np.array([[i,j,10-i-j] for i in range(11) for j in range(11-i)])/10
    return max(tree.find_nearest(Vector(p))[3] for p in (grid@v).reshape(-1,3))
def boundary(v):
    faces=[[tuple(t) for t in tri] for tri in v]
    directed=Counter((a,b) for tri in faces for a,b in zip(tri,tri[1:]+tri[:1]))
    return directed-Counter({(b,a):n for (a,b),n in directed.items()})
old,new,*cases=sys.argv[sys.argv.index('--')+1:]
review=[]
for name in cases:
    for part in ['front','back','insert']:
        a,b=[Path(d)/(name+'-'+part+'.stl') for d in (old,new)]
        if part=='insert':
            if a.exists() or b.exists():
                assert a.read_bytes()==b.read_bytes()
                print(a.name,'byte identical')
            continue
        x,y=protected(a),protected(b)
        print(a.name,'protected',sum(x.values()),'removed',sum((x-y).values()),'added',sum((y-x).values()),flush=True)
        if x!=y:
            v,w=decode(x-y),decode(y-x)
            same=boundary(v)==boundary(w)
            dist=max(deltas(v,w),deltas(w,v))
            print('same patch boundary',same,'sampled max change mm',round(dist,8),flush=True)
            unique=lambda arr:set(map(tuple,arr.reshape(-1,3)))
            print('same vertex set',unique(v)==unique(w),'changed patch centers mm',v.mean(1).round(1).tolist(),flush=True)
            if not same or unique(v)!=unique(w) or dist>=.001:review.append(a.name)
print('REVIEW any changed vertex set, patch boundary or sampled displacement >= 0.001 mm:',review)
if review:raise ValueError('inspect triangulation differences before release to production')
