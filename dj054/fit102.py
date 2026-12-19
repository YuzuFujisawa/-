"""Blender -- FULL LITE. Parametric head rings, not a wearer scan."""
import sys,runpy
import numpy as np
from mathutils import Vector
from pathlib import Path
load=runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))['load']
theta=np.arange(720)*np.pi/360
for root in map(Path,sys.argv[sys.argv.index('--')+1:]):
    for case in ('1','extreme','positive','flat'):
        trees=[load(root/(case+'-'+k+'.stl'))[2] for k in ('front','back','insert')
               if (root/(case+'-'+k+'.stl')).exists()]
        assert len(trees)==(3 if case=='flat' else 2)
        for ratio in (.75,.8,.85):
            ring=np.column_stack([np.cos(theta)*ratio,np.sin(theta)])
            ring*=580/np.linalg.norm(ring-np.roll(ring,1,axis=0),axis=1).sum()
            for z in (-20,0,20):
                gaps=[]
                for x,y in ring:
                    p=Vector((x,y+20,z))
                    gaps.append(min(tree.find_nearest(p)[3] for tree in trees))
                print(root.name,case,ratio,'width,length',np.round(ring.max(0)*2,2),
                      'z',z,'nearest',round(min(gaps),4),'under20',sum(g<20 for g in gaps),
                      'sides',np.round([gaps[0],gaps[360]],3),'front,rear',np.round([gaps[540],gaps[180]],3),flush=True)
