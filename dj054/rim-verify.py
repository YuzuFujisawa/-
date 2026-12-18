"""Blender -- *.stl. Inspect one inward ray per facet, not area-weighted.
Regions are location hints in the DJ054 coordinate system, not part IDs.
"""
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import numpy as np, sys
from pathlib import Path
from collections import defaultdict

def region(fn, p):
    x,y,z=p
    x=abs(x)
    if fn.endswith('insert.stl'):return 'insert'
    if fn.endswith('back.stl'):
        col,row=round(x/32),round((z+60)/35)
        if y>=68 and col<=2 and 0<=row<=4 and (col,row)!=(2,4) and (x-32*col)**2+(z+60-35*row)**2<=13**2:return 'vents'
        if z<=-65 and abs(np.hypot(x/79,(y-36)/85)-1)<.09:return 'neck'
        return 'rear-other'
    if y< -57 and x<57 and -150<z< -88:return 'lower-face'
    if y< -35 and x<54 and -35<z< -9:return 'brow-box'
    if y< -17 and -80<z< -18:return 'eye-zone'
    if z< -65 and y>0:return 'lower-edge'
    return 'front-other'

for fn in sys.argv[sys.argv.index('--')+1:]:
    v=np.fromfile(fn,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v'].astype(float)
    c=v.mean(1)
    n=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
    n/=np.linalg.norm(n,axis=1)[:,None]
    tree=BVHTree.FromPolygons(v.reshape(-1,3).tolist(),np.arange(len(v)*3).reshape(-1,3).tolist(),all_triangles=True)
    short=defaultdict(list)
    accepted=missed=0
    for i in range(len(v)):
        d=Vector(-n[i])
        pt,no,j,t=tree.ray_cast(Vector(c[i])+d*.0001,d,9)
        if pt is None or j==i or d.dot(no)<.5:
            missed+=1
            continue
        accepted+=1
        if t+.0001<3:short[region(fn,c[i])].append((t+.0001,d.dot(no),i))
    print(Path(fn).name,len(v),'accepted',accepted,'excluded',missed,flush=True)
    for k,g in sorted(short.items()):
        pairs=[p for p in g if p[1]>=.95]
        t,a,i=min(pairs or g)
        print(' ',k,'short',len(g),'opposing short',len(pairs),'shortest within',('opposing' if pairs else 'oblique'),round(t,5),'at',c[i].round(3),flush=True)
