import numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import sys
p=Path(sys.argv[sys.argv.index("--")+1]).resolve() if "--" in sys.argv else Path(__file__).resolve().parent/"mesh"
import json
def poly(d):
 return np.array(json.loads((p/f'{d}-0-loop.json').read_text()))
def read(f):
 return np.fromfile(f,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v'].astype(float)
def bvh(t):
 return BVHTree.FromPolygons(t.reshape(-1,3).tolist(),np.arange(len(t)*3).reshape(-1,3).tolist(),all_triangles=True)
def contain(points,loop):
 odd=np.zeros(len(points),bool);x,t=points.T;near=np.full(len(points),np.inf)
 for a,b in zip(loop,np.roll(loop,-1,axis=0)):
  if b[1]!=a[1]:odd^=((a[1]>t)!=(b[1]>t))&(x<a[0]+(b[0]-a[0])*(t-a[1])/(b[1]-a[1]))
  d=b-a;k=np.clip((points-a)@d/(d@d),0,1);near=np.minimum(near,np.linalg.norm(points-a-k[:,None]*d,axis=1))
 return odd,near
for d in (50,60,80):
 f=p/f'{d}-0-front.stl'
 v=read(f); loop=poly(d);lo=loop.min(0);hi=loop.max(0)
 P=np.array([[x,t] for x in np.arange(lo[0]-1,hi[0]+1,.1) for t in np.arange(lo[1]-1,hi[1]+1,.1)])
 expect,dist=contain(P,loop)
 for side in (1,-1):
  xx=side*v[:,:,0];tt=-v[:,:,2]
  a=v[(xx.max(1)>lo[0]-7)&(xx.min(1)<hi[0]+7)&(tt.max(1)>lo[1]-7)&(tt.min(1)<hi[1]+7)&(v[:,:,1].min(1)<-40)]
  surf=bvh(a)
  hit=np.array([surf.ray_cast(Vector((side*x,-165,-t)),Vector((0,1,0)),125)[0] is None for x,t in P])
  bad=hit!=expect
  print('projection',d,side,'samples',len(P),'mismatch',sum(bad),'max_edge_error',float(dist[bad].max()) if bad.any() else 0,'visible_bounds',P[hit].min(0),P[hit].max(0),flush=True)
  assert not np.any(bad&(dist>.12))
  n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);n/=np.linalg.norm(n,axis=1)[:,None]
  g=a[n[:,1]<-.5];outer=bvh(g)
  A=a[n[:,1]>.5]
  weights=np.array([[i,j,4-i-j] for i in range(5) for j in range(5-i)])/4
  pts=(weights@A).reshape(-1,3)
  xy=np.array([side*pts[:,0],-pts[:,2]]).T
  inside,edge=contain(xy,loop)
  # At least 1.65 mm away from outer outline = at least 1 mm past nominal flare.
  keep=(~inside)&(edge>=1.65)&(edge<=5)
  pts=pts[keep]
  ds=np.array([outer.find_nearest(Vector(pt))[3] for pt in pts])
  print('wall band',d,side,len(ds),'min',ds.min(),'below3',sum(ds<3),flush=True)
