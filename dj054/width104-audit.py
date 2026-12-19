"""Blender -- baseline trial [case ...] : direct STL wall and clearance audit."""
import runpy,sys
from pathlib import Path
import numpy as np
from mathutils import Vector

folder=Path(__file__).parent
load=runpy.run_path(str(folder/'insert-verify.py'))['load']
base,trial,*cases=sys.argv[sys.argv.index('--')+1:]
theta=np.arange(720)*np.pi/360
for name in cases or ['extreme']:
    trees=[]
    for part in ['front','back']:
        file=name+'-'+part+'.stl'
        v,n,tree=load(Path(trial)/file)
        trees.append(tree)
        old=np.fromfile(Path(base)/file,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v']
        # Axis regions and protected apertures; compare oriented surfaces,
        # independent of STL triangle order or the starting corner.
        def patch(a):
            x,y,z=np.abs(a[:,:,0]),a[:,:,1],a[:,:,2]
            lock=(y < -70)|(x<57)|((x<73)&(y>95))|((x<81)&(z<-78))
            b=a[lock.all(axis=1)].astype('<f4')
            # Canonicalize ties with a lexicographic comparison.
            k=np.lexsort((b[:,:,2],b[:,:,1],b[:,:,0]),axis=1)[:,0]
            return np.sort(b[np.arange(len(b))[:,None],(k[:,None]+np.arange(3))%3].copy().reshape(-1,9).view('V36').ravel())
        a,b=patch(old),patch(v)
        hits=[];side=[];oblique=miss=0
        for i,p in enumerate(v.mean(1)):
            d=Vector(-n[i])
            q,no,j,t=tree.ray_cast(Vector(p)+d*.0001,d,10)
            if q is None or j==i:miss+=1
            elif d.dot(no)>=.95:
                hits.append(t+.0001)
                if abs(p[0])>80 and -60<p[1]<100 and -70<p[2]<95:side.append(t+.0001)
            elif d.dot(no)>=.5 and t+.0001<3:oblique+=1
        print(name,part,'protected',len(a),'removed',len(np.setdiff1d(a,b)),'added',len(np.setdiff1d(b,a)),
              'opposing',len(hits),'min',round(min(hits),6),'short',sum(t<3 for t in hits),
              'side percentiles',np.round(np.percentile(side,[0,5,50,95]),5),'oblique',oblique,'miss',miss,flush=True)
    for ratio in (.75,.80,.85):
        ring=np.column_stack([np.cos(theta)*ratio,np.sin(theta)])
        ring*=580/np.linalg.norm(ring-np.roll(ring,1,axis=0),axis=1).sum()
        minima=[]
        for z in (-20,0,20):
            minima.append(min(tree.find_nearest(Vector((x,y+20,z)))[3] for x,y in ring for tree in trees))
        print(name,ratio,'base',np.round(minima,6),flush=True)
