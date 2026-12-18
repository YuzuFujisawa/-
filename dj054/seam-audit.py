"""Blender -- <closed-check QA_PARTS folder> [1 extreme ...]
Bound separation over continuous triangles and inspect neck edge angles.
"""
from pathlib import Path
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import numpy as np, sys

def load(path):
    v=np.fromfile(path,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v'].astype(float)
    assert path.stat().st_size==84+50*len(v)
    n=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
    length=np.linalg.norm(n,axis=1)
    assert np.all(length>0)
    return v,n/length[:,None],BVHTree.FromPolygons(v.reshape(-1,3).tolist(),np.arange(v.size//3).reshape(-1,3).tolist(),all_triangles=True)

z=np.arange(-208,209,4)
t=22.42-.925*z
y=(t+38.1-np.sqrt((t-38.1)**2+102))*.5
# Pairs with |delta Z| >= 0.5 mm already exceed the target gap.
# Within each front slab, use the largest slope reachable within 0.5 mm.
slopes=abs(np.diff(y)/4)
scale=np.hypot(1,np.maximum.reduce([slopes,np.r_[0,slopes[:-1]],np.r_[slopes[1:],0]]))
def audit(data,other,sign):
    v,n,_=data
    # In each Z slab sign*(Y-seam(Z)) is affine. Its minimum is attained
    # at a vertex or at the intersection of an edge with a slab boundary.
    dist=sign*(v[:,:,1]-np.interp(v[:,:,2],z,y))
    # Ears are added after cutting the front. For any triangles outside
    # the nominal half-space bound, use distance-to-mesh minus a bounding
    # radius, subdividing only as needed. Never discard a close pair.
    extra=dist.min(1)<.23998
    def bound(tri,level):
        p=tri.mean(0)
        d=other.find_nearest(Vector(p))[3]-np.linalg.norm(tri-p,axis=1).max()-.00005
        if d>.36 or level>=8:return d
        a,b,c=tri
        u,w,r=(tri+tri[[1,2,0]])/2
        return min(bound(np.array(t),level+1) for t in ((a,u,r),(b,w,u),(c,r,w),(u,w,r)))
    outside=min((bound(tri,0) for tri in v[extra]),default=np.inf)
    print('off-seam triangles',extra.sum(),'lower bound',outside,flush=True)
    assert v[:,:,2].min()>z[0] and v[:,:,2].max()<z[-1]
    worst=np.full(len(scale),np.inf)
    idx=np.searchsorted(z,v[:,:,2],side="right")-1
    np.minimum.at(worst,idx[~extra],dist[~extra])
    lo=v[:,:,2].min(1);hi=v[:,:,2].max(1)
    for k,(h,b) in enumerate(zip(z,y)):
        if not 0<k<len(scale):continue
        at=dist[(v[:,:,2]==h)&~extra[:,None]]
        if len(at):worst[k-1:k+1]=np.minimum(worst[k-1:k+1],at.min())
        tris=v[(lo<h)&(hi>h)&~extra]
        for i in range(3):
            a,c=tris[:,i],tris[:,i-1]
            cross=(a[:,2]<h)&(c[:,2]>h)|(c[:,2]<h)&(a[:,2]>h)
            if not cross.any():continue
            a,c=a[cross],c[cross]
            q=a[:,1]+(h-a[:,2])*(c[:,1]-a[:,1])/(c[:,2]-a[:,2])
            worst[k-1:k+1]=np.minimum(worst[k-1:k+1],(sign*(q-b)).min())
    seam=np.unique(v[dist<=.2401],axis=0)
    sample=min((other.find_nearest(Vector(p))[3],tuple(p)) for p in seam)
    print('side',sign,'min signed margin',round(worst.min(),7),'nearest seam vertex',sample,flush=True)
    # Exact polygon perimeter of the 144-sided neck cutter in scaled XY.
    x=v[:,:,0]/79;u=(v[:,:,1]-36)/85
    theta=np.pi/144
    on=(abs(np.hypot(x,u)*np.cos(np.arctan2(u,x)%(2*theta)-theta)-np.cos(theta))<2e-6)&(v[:,:,2]<=-70.999)
    neck=np.all(on,axis=1)&(abs(n[:,2])<.0001)
    edges={}
    for i in np.flatnonzero(on.sum(1)>=2):
        for j in range(3):
            if on[i,j] and on[i,j-1]:
                a,b=v[i,j],v[i,j-1]
                edges.setdefault(tuple(sorted((tuple(a),tuple(b)))),[]).append((i,a-b))
    convex=[];concave=0
    for edge,pair in edges.items():
        assert len(pair)==2
        (i,d),(j,_)=pair
        if neck[i]==neck[j]:continue
        if np.dot(np.cross(n[i],n[j]),d)<0:
            concave+=1
            continue
        angle=np.degrees(np.arccos(np.clip(-n[i].dot(n[j]),-1,1)))
        convex.append((angle,tuple(np.mean(edge,0).round(4))))
    assert convex
    print('neck convex edges',len(convex),'concave',concave,'below 30 degrees',sum(a<30 for a,p in convex),'minimum angle and midpoint',min(convex))
    return worst,sample[0],outside

args=sys.argv[sys.argv.index('--')+1:]
for name in args[1:] or ['1','extreme']:
    print('case',name)
    a,b=(load(Path(args[0])/(name+'-'+k+'.stl')) for k in ['front','back'])
    front,fa,extraF=audit(a,b[2],-1)
    back,ba,extraB=audit(b,a[2],1)
    # The signed function is Lipschitz. Vertex samples give an upper bound.
    lower=min(.5,extraF,extraB,((front+back.min())/scale).min())
    print('distance bracket mm',lower,min(fa,ba),flush=True)
    assert .352<lower<=min(fa,ba)+.00005
# The 0.352 bound is a regression check on these cuts, not a print tolerance.
