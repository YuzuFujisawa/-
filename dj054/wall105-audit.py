"""Blender -- output.json file.stl ... . Independent STL face-centre audit."""
from pathlib import Path
import json,runpy,sys
from mathutils import Vector

load=runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))['load']
dest,*files=map(Path,sys.argv[sys.argv.index('--')+1:])
rows=[]
for file in files:
    v,n,tree=load(file)
    r=dict(name=file.parent.name+'/'+file.name,faces=len(v),opposing=0,low=0,
           paired=0,obliqueLow=0,miss=0,minimum=None)
    def ray(i,p,d):
        q,no,j,t=tree.ray_cast(p+d*.0001,d,10)
        if q is None or j==i:return None
        return q,no,j,t+.0001,d.dot(no)
    for i,p in enumerate(v.mean(1)):
        h=ray(i,Vector(p),Vector(-n[i]))
        if h is None:
            r['miss']+=1
            continue
        q,no,j,d,align=h
        if align<.95:
            if align>=.5 and d<3:r['obliqueLow']+=1
            continue
        r['opposing']+=1
        if r['minimum'] is None or r['minimum']>d:
            r.update(minimum=d,origin=p.tolist(),face=i,hit=list(q))
        if d<3:
            r['low']+=1
            back=ray(j,q,-no)
            if back and back[4]>=.95 and back[3]<3:r['paired']+=1
    print(r,flush=True)
    rows.append(r)
    del tree,v,n
dest.write_text(json.dumps(rows,indent=2),encoding='utf8')
