"""Blender -b -P dj054/fit103.py -- output.json parts [lite]. Units: mm."""
import json, runpy, sys
from pathlib import Path
import numpy as np
from mathutils import Vector

load = runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))['load']
dest, *roots = map(Path, sys.argv[sys.argv.index('--')+1:])
theta = np.arange(720)*np.pi/360
results = []
for root in roots:
    for case in ('1', 'extreme', 'flat', 'positive'):
        trees = {k: load(p)[2] for k in ('front','back','insert')
                 if (p := root/f'{case}-{k}.stl').exists()}
        assert len(trees) == (3 if case=='flat' else 2)
        shifts = [-10,-5,0,5,10] if root==roots[0] and case in ('1','extreme') else [0]
        for dy in shifts:
            for ratio in (.75,.8,.85):
                ring = np.column_stack([np.cos(theta)*ratio, np.sin(theta)])
                ring *= 580/np.linalg.norm(ring-np.roll(ring,1,axis=0),axis=1).sum()
                for z in (-20,0,20):
                    hits = []
                    origin = Vector((0,20+dy,z))
                    crossings = misses = 0
                    for x,y in ring:
                        d = Vector((x,y,0))
                        p = origin+d
                        distance,key,q = min((r[3],k,list(r[0])) for k,tree in trees.items()
                                             if (r:=tree.find_nearest(p))[0] is not None)
                        hits.append((distance,key,list(p),q))
                        entry = min((t for tree in trees.values()
                                     if (t:=tree.ray_cast(origin,d.normalized())[3]) is not None),default=None)
                        if entry is None: misses += 1
                        elif entry <= d.length: crossings += 1
                    distance,key,p,q = min(hits)
                    quadrants = [min(hits[(j+i)%720][0] for i in range(-90,90)) for j in (0,180,360,540)]
                    results.append(dict(folder=root.name,case=case,dy=dy,ratio=ratio,z=z,
                                        distance=distance,part=key,point=p,nearest=q,
                                        below20=sum(h[0]<20 for h in hits),sectors=quadrants,
                                        crossings=crossings,misses=misses))
            row = min(results[-9:],key=lambda r:r['distance'])
            print(root.name,case,dy,round(row['distance'],5),row['ratio'],row['z'],row['part'],
                  np.round(row['point'],2),np.round(row['nearest'],2),
                  'crossings',sum(r['crossings'] for r in results[-9:]),flush=True)
dest.write_text(json.dumps(results,indent=1),encoding='utf8')
