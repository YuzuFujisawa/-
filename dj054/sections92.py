"""Blender -b -P dj054/sections92.py -- old matrix
Local plane/mesh sections normal to the projected cutting boundaries.
Interior ray comparisons use common coordinates, not an anatomical fit model.
"""
import json,sys,runpy
from pathlib import Path
import numpy as np
from mathutils import Vector
load=runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))['load']
old,root=map(Path,sys.argv[sys.argv.index('--')+1:][:2])
front=load(root/'60-0-front.stl')
back=load(root/'60-0-back.stl')

def section(data,origin,tangent,radial,axis):
    # u is the direction away from the hole. v is the through-cut direction.
    vertices,normals,_=data
    tangent,radial,axis=map(np.asarray,(tangent,radial,axis))
    dist=(vertices-origin)@tangent
    mask=(dist.min(1)<0)&(dist.max(1)>=0)
    tris,dist=vertices[mask]-origin,dist[mask]
    seg=[]
    for tri,d,n in zip(tris,dist,normals[mask]):
        ab=[]
        for i,j in [(0,1),(1,2),(2,0)]:
            if (d[i]<0)!=(d[j]<0):
                q=tri[i]+(tri[j]-tri[i])*d[i]/(d[i]-d[j])
                ab.append(np.array([q@radial,q@axis]))
        if len(ab)==2 and np.linalg.norm(ab[0]-ab[1])>1e-7:
            seg.append((*ab,np.array([n@radial,n@axis])))
    values=[]
    for u in np.r_[np.linspace(.15,1.60,30),np.linspace(1.65,5,35)]:
        # Cast from the external side, then across the section along its local normal.
        cuts=[(a[1]+(u-a[0])*(b[1]-a[1])/(b[0]-a[0]),n)
              for a,b,n in seg if (a[0]<u)!=(b[0]<u) and n[1]<-.2]
        if not cuts:continue
        v,n=min(cuts,key=lambda x:x[0])
        p=np.array([u,v]);d=-n/np.linalg.norm(n)
        hits=[]
        for a,b,m in seg:
            r=b-a;det=d[0]*r[1]-d[1]*r[0]
            if abs(det)<1e-10:continue
            q=a-p;t=(q[0]*r[1]-q[1]*r[0])/det;k=(q[0]*d[1]-q[1]*d[0])/det
            if t>.0001 and 0<=k<=1:hits.append((t,float(d@m/np.linalg.norm(m))))
        if hits:
            t,c=min(hits)
            if t<9 and c>=.95:values.append((u,t))
    return values

def report(name,groups):
    near=[x for g in groups for u,x in g if u<1.65]
    print(name,'0.15–1.60 accepted',len(near),'min',round(min(near),5) if near else None,'below3',sum(x<3 for x in near))
    vals=[x for g in groups for u,x in g if u>=1.65]
    print(name,'planes',len(groups),'with accepted hits',sum(bool(g) for g in groups),
          'accepted',len(vals),'min',round(min(vals),5) if vals else None,'below3',sum(x<3 for x in vals),flush=True)
    assert vals

for label in ['eye','loop']:
    xy=np.array(json.loads((root/('60-0-'+label+'.json')).read_text()))
    groups=[]
    for i in np.linspace(0,len(xy)-1,12,dtype=int):
        a,b=xy[i],xy[(i+1)%len(xy)]
        x,t=(a+b)/2;u,v=(b-a)/np.linalg.norm(b-a)
        r=np.array([v,0,u])
        if r@np.array([x-xy[:,0].mean(),0,-t+xy[:,1].mean()])<0:r=-r
        groups.append(section(front,[x,0,-t],[u,0,-v],r,[0,1,0]))
    report(label,groups)
groups=[]
for row in range(5):
    for j in (1,-1):
        # At the top and bottom of the central vent, dZ/dtheta=0.
        groups.append(section(back,[.001,0,-60+35*row+7.2*j+1.15],[1,0,0],[0,0,j],[0,-1,0]))
report('central vents',groups)
groups=[]
for a in np.linspace(.22,np.pi-.22,12):
    x,y=79*np.cos(a),36+85*np.sin(a)
    v=np.array([-79*np.sin(a),85*np.cos(a),0]);v/=np.linalg.norm(v)
    groups.append(section(back,[x,y,0],v,[v[1],-v[0],0],[0,0,1]))
report('neck rear half',groups)
for prefix in ['60-0','60-0-extreme','60-4-flat']:
    a,b=[load(d/(prefix+'-front.stl'))[2] for d in (old,root)]
    losses=[];missing=0;normal=[];nearest=[]
    for x in np.arange(-54,54.01,.5):
        for z in np.arange(-144,-87.99,.5):
            o=Vector((x,0,z))
            ra,rb=[q.ray_cast(o,Vector((0,-1,0)),150) for q in [a,b]]
            r,s=ra[3],rb[3]
            if (r is None)!=(s is None):missing+=1
            elif r is not None and min(r,s)>57:
                losses.append((r-s,x,z))
                if r-s>.0001:
                    nearest.append(a.find_nearest(rb[0])[3])
                if min(ra[1].y,rb[1].y)>.5:normal.append(r-s)
    print(prefix,'largest nearest distance to prior mesh for earlier hits',max(nearest,default=0),
          'paired +Y-facing normals >0.5',len(normal),'max axial delta',max(normal,default=0))
    print(prefix,'inner depth pairs',len(losses),'max Y ray loss, X, Z',max(losses),'hit status changes',missing,flush=True)
for z in (-40,0,40,65):
    for y in (0,20):
        widths=[]
        for side in (-1,1):
            hits=[q[2].ray_cast(Vector((0,y,z)),Vector((side,0,0)),200)[3] for q in [front,back]]
            widths.append(min((t for t in hits if t is not None),default=None))
        if None not in widths:print('lateral Y,Z',y,z,'width',round(sum(widths),3),'after 2 x 20 mm',round(sum(widths)-40,3))
