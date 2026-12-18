"""Blender -- old-front.stl new-front.stl [pitch]. Compare real STL at matched rays.
Angle = adjacent flat triangle normals. Fixed grid avoids weighting by facet density.
"""
from pathlib import Path
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import numpy as np,sys
args=sys.argv[sys.argv.index('--')+1:]
pitch=float(args[2]) if len(args)>2 else .4
x,z=np.meshgrid(np.arange(-118,118.01,pitch),np.arange(-151,115.01,pitch))
def read(f):
    v=np.fromfile(f,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v'].astype(float)
    assert Path(f).stat().st_size==84+50*len(v)
    tree=BVHTree.FromPolygons(v.reshape(-1,3).tolist(),np.arange(v.size//3).reshape(-1,3).tolist(),all_triangles=True)
    print(Path(f).name,len(v),flush=True)
    out=np.full((x.size,4),np.nan)
    d=Vector((0,1,0))
    for i,(u,t) in enumerate(zip(x.flat,z.flat)):
        p,n,j,r=tree.ray_cast(Vector((u,-200,t)),d,260)
        if p is not None:out[i]=(*n,p.y)
    return out.reshape(*x.shape,4)
a=read(args[0])
b=read(args[1]) if args[1]!=args[0] else a
hit=np.isfinite(a[:,:,3])
assert np.array_equal(hit,np.isfinite(b[:,:,3]))
delta=np.abs(b[:,:,3]-a[:,:,3])
ok=(a[:,:,1]<-.55)&(b[:,:,1]<-.55)
print('all paired',hit.sum(),'max depth delta mm',np.nanmax(delta),'moved >1um',np.sum(delta>.001),flush=True)
def describe(name,mask):
    mask=mask&ok
    diffs=[[],[]]
    for axis in [0,1]:
        use=mask&np.roll(mask,1,axis)
        if axis==0:use[0,:]=False
        else:use[:,0]=False
        for g in [a,b]:use &= np.abs(g[:,:,3]-np.roll(g[:,:,3],1,axis))<2*pitch
        for i,g in enumerate([a,b]):
            n=g[:,:,:3]
            dot=(n[use]*np.roll(n,1,axis)[use]).sum(1)
            diffs[i].append(np.degrees(np.arccos(np.clip(dot,-1,1))))
    print(name,'rays',mask.sum(),'max delta mm',np.round(delta[mask].max(),6))
    for d in diffs:
        w=np.concatenate(d)
        print(' angle rms,p95,p99,max,>5deg',np.round([np.sqrt(np.mean(w*w)),*np.percentile(w,[95,99,100])],4),np.sum(w>5))
u=abs(x)
describe('cheeks',(u>=28)&(u<=69)&(z>=-107)&(z<=-78))
describe('nose',(u<16)&(z>=-95)&(z<=-55))
describe('chin',(u<=42)&(z<-118))
describe('eye zone',(u>=10)&(u<=86)&(z>=-72)&(z<-34))
describe('brow',(u<=61)&(z>=-34)&(z<=-8))
describe('ear',(u>=95)&(z>=-100)&(z<=0))
describe('forehead',(u<80)&(z>0)&(z<76))
