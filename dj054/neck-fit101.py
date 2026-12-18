"""Blender -- OLD NEW 1 extreme custom flat
Compare top and underside hits 0.01 mm outside the nominal polygon and beyond
the maximal flare. Open seam gaps and missing hits are reported separately.
"""
import numpy as np,runpy,sys
from mathutils import Vector
from pathlib import Path
load=runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))['load']
old,new,*cases=sys.argv[sys.argv.index('--')+1:]
theta=np.arange(144)*np.pi/72
ring=np.column_stack((79*np.cos(theta),85*np.sin(theta)))
points=np.array([a+(b-a)*u for a,b in zip(ring,np.roll(ring,-1,axis=0))
                 for u in np.arange(20)/20])
def sample(trees,rad,sign):
    d=Vector((0,0,sign))
    z=-180 if sign>0 else -71
    out=[]
    for x,y in points*(1+rad/79):
        o=Vector((x,36+y,z))
        out.append(min((t for tree in trees if (t:=tree.ray_cast(o,d,109)[3]) is not None),default=np.nan))
    return np.array(out)
for case in cases:
    a,b=[[load(Path(folder)/(case+'-'+k+'.stl'))[2] for k in ('front','back')] for folder in (old,new)]
    for rad in (.001,.01,.05,.15,.3,.65,1.,1.4):
        # Upward from -180 and downward from -71. Two exterior hits
        # bracket the material here, except at the open seam. The computed
        # span is an axial chord, not a certificate of normal thickness.
        z=109-sample(b,rad,1)-sample(b,rad,-1)
        print(case,rad,'axial pairs',np.isfinite(z).sum(),'min',round(np.nanmin(z),6),
              'below3',np.sum(z<3),flush=True)
        if np.any(z<3):
            prior=109-sample(a,rad,1)-sample(a,rad,-1)
            xy=points[z<3]*(1+rad/79)+[0,36]
            print('short XY',xy,'before',prior[z<3],'after',z[z<3],flush=True)
            # Guard both the numeric change and the cause. An unchanged
            # sub-target chord away from the seam still needs investigation.
            assert np.all(abs(prior[z<3]-z[z<3])<.001)
            for x,y in xy:
                at_seam=False
                for sign,h in ((1,-180),(-1,-71)):
                    hits=[(t,p) for tree in b for p,n,i,t in [tree.ray_cast(
                        Vector((x,y,h)),Vector((0,0,sign)),109)] if p is not None]
                    _,pt=min(hits,key=lambda pair:pair[0])
                    levels=np.arange(-208,209,4)
                    r=22.42-.925*levels
                    seam=np.interp(pt.z,levels,(r+38.1-np.sqrt((r-38.1)**2+102))*.5)
                    if abs(abs(pt.y-seam)-.24)<.0001:at_seam=True
                assert at_seam, 'short chord outside seam'
            print('confirmed unchanged seam endpoints',len(xy),flush=True)
        assert np.isfinite(z).sum()>2800
    for rad in (.01,1.4):
        for sign in (-1,1):
            u,v=[sample(pair,rad,sign) for pair in (a,b)]
            misses=np.sum(np.isnan(u)!=np.isnan(v))
            diff=v-u
            print(case,rad,('inside' if sign<0 else 'underside'),'pairs',np.isfinite(diff).sum(),
                  'changed coverage',misses,'delta',round(np.nanmin(diff),6),round(np.nanmax(diff),6),flush=True)
            if sign<0 or rad>1:
                assert not misses and np.nanmax(abs(diff))<.001
            else:assert np.nanmin(diff)>-.001
