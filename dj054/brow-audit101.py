"""Blender -- REGRESSION_PARTS CUTTER_SCRATCH
Reproduce oblique hits and test which original surfaces generated each endpoint.
Use the real Boolean output for the primary measurement. A second measurement
on uncut skins is diagnostic only and cannot qualify the printed edge.
"""
from pathlib import Path
from mathutils import Vector
import numpy as np,sys,json,runpy
from collections import Counter
root,src=map(Path,sys.argv[sys.argv.index('--')+1:])
load=runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))['load']
axis=Vector((0,1,0));eps=.0001
def rows(loop,sign):
    xy=np.array([(sign*x,-t) for x,t in loop])
    pairs=list(zip(xy,np.roll(xy,-1,axis=0)))
    winding=np.sign(sum(x*v-y*u for (x,y),(u,v) in pairs))
    for a,b in pairs:
        x,z=(a+b)/2
        dx,dz=(b-a)*winding
        yield Vector((x,-170,z)),Vector((dz,0,-dx)).normalized()
def measure(tree,edge,radial):
    for offset in (.05,.15,.5,1.,1.6):
        p,n,i,t=tree.ray_cast(edge+radial*offset,axis,148)
        if p is None:continue
        q,m,j,c=tree.ray_cast(p+axis*eps,axis,148-t)
        if q is None or i==j or n.dot(axis)>=0 or m.dot(axis)<=0:continue
        for a,b,k,end in [(p,n,i,'outer'),(q,m,j,'inner')]:
            if end=='inner' and offset<=.65:continue
            d=-(radial*b.dot(radial)+axis*b.dot(axis)).normalized()
            h,r,w,l=tree.ray_cast(a+d*eps,d,9)
            if h is None or k==w or l+eps>=3:continue
            u=(h-edge).dot(radial)
            if end=='outer' and u<=.65:continue
            if abs(u)<.001 and r.dot(radial)<-.999:continue
            if -b.dot(r)>=.95 and d.dot((radial*r.dot(radial)+axis*r.dot(axis)).normalized())>=.95:continue
            yield end,a,h,d,l+eps
for gap in (80,50,60):
    def surface(key):return load(src/f'{gap}-{key}.stl')[2]
    loop=json.loads((root/f'{gap}-0-extreme-loop.json').read_text())
    raw=(src/f'{gap}-front.stl').read_bytes()
    for eye in range(6):
        prefix=f'{gap}-{eye}-extreme'
        if eye==0:assert raw==(root/(prefix+'-front.stl')).read_bytes()
        assert loop==json.loads((root/(prefix+'-loop.json')).read_text())
    skins={'inner':surface('inner'),'outer':surface('outer')}
    cutters={sign:surface(sign) for sign in (-1,1)}
    counts=Counter();details=[]
    for eye in range(6):
        tree=load(root/f'{gap}-{eye}-extreme-front.stl')[2]
        for sign in (-1,1):
            sources={**skins,'tool':cutters[sign]}
            for edge,r in rows(loop,sign):
                for end,a,h,d,l in measure(tree,edge,r):
                    def classify(p):
                        return '+'.join(k for k,v in sources.items() if v.find_nearest(p)[3]<.0001) or 'unknown'
                    origin,target=classify(a),classify(h)
                    counts[origin,target]+=1
                    ref=skins['inner' if end=='outer' else 'outer']
                    other=ref.ray_cast(a+d*eps,d,12)[3]
                    if other is None:raise ValueError('reference skin missed')
                    details.append((l,other+eps,tuple(a),tuple(h),cutters[sign].find_nearest(h)[3]))
    print('gap',gap,'counts',dict(counts),flush=True)
    assert len(details)=={80:258,50:12,60:0}[gap], 'unexpected count, review all endpoints'
    if details:
        print('shortest',min(details),'min uncut comparison',min(d[1] for d in details),
              'max tool distance',max(d[4] for d in details),flush=True)
        assert all(o in skins and t=='tool' for o,t in counts)
        assert min(d[1] for d in details)>=3
