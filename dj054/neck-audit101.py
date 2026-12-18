"""python3 dj054/neck-audit101.py OLD NEW 1 extreme flat custom
Scan *all* edge pairs at the original or flared entrance, including the seam.
Both endpoints are in a band that encloses the entire new cutter footprint.
"""
from pathlib import Path
import sys,numpy as np

def inspect(path):
    v=np.fromfile(path,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v'].astype(float)
    assert path.stat().st_size==84+50*len(v)
    n=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
    vol=np.einsum('ij,ij',v[:,0],n)/6
    n/=np.linalg.norm(n,axis=1)[:,None]
    x=v[:,:,0]/79;y=(v[:,:,1]-36)/85
    theta=np.pi/144
    offset=79*(np.hypot(x,y)*np.cos(np.arctan2(y,x)%(2*theta)-theta)/np.cos(theta)-1)
    below=v[:,:,2]<-70.999
    assert offset[below].min()>-.0001
    near=(offset>=-.0001)&(offset<1.25)&below
    edges={}
    for i in np.flatnonzero(near.sum(1)>=2):
        for j in range(3):
            if near[i,j] and near[i,j-1]:
                a,b=v[i,j],v[i,j-1]
                key=tuple(sorted((tuple(a),tuple(b))))
                edges.setdefault(key,[]).append((i,a-b))
    convex=[]
    for edge,pair in edges.items():
        assert len(pair)==2
        (i,d),(j,e)=pair
        assert np.array_equal(d,-e)
        if np.dot(np.cross(n[i],n[j]),d)<0:continue
        angle=np.degrees(np.arccos(np.clip(-n[i].dot(n[j]),-1,1)))
        convex.append((angle,tuple(np.mean(edge,0).round(4))))
    angle,point=min(convex)
    print(path.name,'edge pairs',len(edges),'under30',sum(a<30 for a,p in convex),
          'min',round(angle,4),'at',list(map(float,point)),flush=True)
    return vol.sum(),angle
old,new,*cases=sys.argv[1:]
for name in cases:
    for part in ['front','back']:
        f=f'{name}-{part}.stl'
        a,_=inspect(Path(old)/f)
        b,m=inspect(Path(new)/f)
        print('removed mm3',round(a-b,4),flush=True)
        assert a>b and m>=30
