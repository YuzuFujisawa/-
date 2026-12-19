"""Blender -- base root rate [rate ...] : actual binary STL, mm."""
import sys,runpy,json
from pathlib import Path
import numpy as np
from mathutils import Vector
load=runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))['load']
base,root,*rates=sys.argv[sys.argv.index('--')+1:]
def summary(a):
    return [round(float(t),6) for t in np.percentile(a,[0,50,95,99,100])]
def wall(data):
    v,n,bvh=data
    hits=[];oblique=miss=0
    for i,p in enumerate(v.mean(1)):
        d=Vector(-n[i])
        q,no,j,t=bvh.ray_cast(Vector(p)+d*.0001,d,10)
        if q is None or i==j:miss+=1
        elif d.dot(no)>=.95:hits.append(t+.0001)
        elif d.dot(no)>=.5 and t+.0001<3:oblique+=1
    return dict(opposing=len(hits),short=sum(x<3 for x in hits),mm=summary(hits),obliqueShort=oblique,miss=miss)
def compare(src,dst):
    v,n,_=src
    _,norm,tree=dst
    # Vertices, edge midpoints and face centres in each direction.
    pts=np.unique(np.vstack([v.reshape(-1,3),((v+np.roll(v,1,axis=1))*.5).reshape(-1,3)]),axis=0)
    ds=[tree.find_nearest(Vector(p))[3] for p in pts]
    # At a sharp common edge a float32 nearest query may choose the
    # neighbouring triangle. Record identical oriented faces separately.
    def key(tri):
        a,b,c=map(tuple,tri)
        return min((a,b,c),(b,c,a),(c,a,b))
    exact={key(t) for t in dst[0]}
    dot=[];unchanged=0;peak=0;point=None
    for j,p in enumerate(v.mean(1)):
        q,no,k,d=tree.find_nearest(Vector(p))
        ds.append(d)
        if key(v[j]) in exact:
            unchanged+=1
            continue
        dot.append(n[j].dot(norm[k]))
        if d>peak:peak=d;point=p.round(2).tolist()
    return dict(samples=len(ds),distance=summary(ds),unchanged=unchanged,peakCenter=point,
                changedAngle=summary(np.rad2deg(np.arccos(np.clip(dot,-1,1)))))
for part in ['front','back']:
    file='1-'+part+'.stl'
    a=load(Path(base)/file)
    print('base',part,wall(a),flush=True)
    for rate in rates:
        b=load(Path(root)/rate/file)
        print(rate,part,wall(b),flush=True)
        print(rate,part,'original to reduced',compare(a,b),flush=True)
        print(rate,part,'reduced to original',compare(b,a),flush=True)
