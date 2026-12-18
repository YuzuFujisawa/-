"""Blender -b --python-exit-code 1 -P dj054/edge-sections92.py -- <viewport-check output>
Local cross sections of the exported STL. Only dry geometry, dimensions in mm.
"""
import json
import math
from collections import Counter, defaultdict
from pathlib import Path
import runpy
import sys

import numpy as np
from mathutils import Vector

load = runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))['load']
root = Path(sys.argv[sys.argv.index('--') + 1])
stats = defaultdict(Counter)
lowest = {}
offsets = (.05, .15, .5, 1., 1.6)
epsilon = .0001

def record(label, key, distance, point):
    data = stats[label]
    data[key] += 1
    if distance < 3:
        data[key+'<3'] += 1
    entry = (round(distance, 5), tuple(round(x, 4) for x in point))
    if (label, key) not in lowest or lowest[label, key] > entry:
        lowest[label, key] = entry

def probe(label, tree, edge, outward, axis, span, flare=0.):
    """The section plane contains both the cut axis and the outward 2D normal.
    Intersect its rays with original triangles directly, without rasterization.
    Start at both ends of the first material chord. Reject corner hits separately.
    """
    data = stats[label]
    data['planes'] += 1
    plane_ok = False
    for off in offsets:
        start = edge + outward*off
        p, n, i, dist = tree.ray_cast(start, axis, span)
        if p is None:
            data['noChord'] += 1
            continue
        q, m, j, chord = tree.ray_cast(p + axis*epsilon, axis, span-dist)
        if q is None or i == j or n.dot(axis) >= 0 or m.dot(axis) <= 0:
            data['badChord'] += 1
            continue
        record(label, 'axis', chord+epsilon, p)
        if '/seam-' in label and chord+epsilon < 3:
            if abs(m.z) < .001 and abs(math.hypot(q.x/79,(q.y-36)/85)-1) < .0003:
                data['shortToNeck'] += 1
            elif n.dot(m) > .8:
                data['shortSameFacing'] += 1
            else:
                data['shortUnknown'] += 1
        for origin, normal, face, end in [(p,n,i,'outer'),(q,m,j,'inner')]:
            # The exit of an axial chord may still lie on the smooth brow flare.
            if flare and end == 'inner' and off <= flare:
                data['flareStart'] += 1
                continue
            direction = -(outward*normal.dot(outward) + axis*normal.dot(axis))
            direction.normalize()
            hit, target, other, length = tree.ray_cast(origin+direction*epsilon, direction, 9)
            if hit is None or face == other:
                data['miss'] += 1
                continue
            length += epsilon
            radial = (hit-edge).dot(outward)
            alignment = -normal.dot(target)
            proj = outward*target.dot(outward) + axis*target.dot(axis)
            if flare and end == 'outer' and radial <= flare:
                record(label, 'flareZone', length, origin)
            elif abs(radial) < .001 and target.dot(outward) < -.999:
                record(label, 'cut', length, origin)
            elif alignment < .95 or direction.dot(proj.normalized()) < .95:
                record(label, 'oblique', length, origin)
            else:
                record(label, end, length, origin)
                plane_ok = True
    data['validPlanes'] += int(plane_ok)

def loop(label, tree, xy, axis_id, start, stop, flare=0.):
    """Select midpoint of every polygon edge. No convexity assumption."""
    pts = np.array(xy)
    pairs = list(zip(pts, np.roll(pts, -1, axis=0)))
    winding = np.sign(sum(x*v-y*u for (x,y),(u,v) in pairs))
    assert winding
    axis = Vector((0,0,0))
    axis[axis_id] = np.sign(stop-start)
    def lift(a,b,c):
        v = [a,b]
        v.insert(axis_id,c)
        return Vector(v)
    for a,b in pairs:
        dx,dy = (b-a)*winding
        outward = lift(dy,-dx,0).normalized()
        probe(label,tree,lift(*((a+b)/2),start),outward,axis,abs(stop-start),flare)

def shell_checks(case, front, back):
    def angles(n):
        return (2*math.pi*i/n for i in range(n))
    for row in range(5):
        for col in range(-2,3):
            if abs(col)==2 and row==4:
                continue
            pts = [(32*col + 7.2*math.cos(t) - 1.15*math.sin(2*t),
                    -60 + 35*row + 7.2*math.sin(t) - 1.15*math.cos(2*t)) for t in angles(48)]
            loop(case+f'/vent-{abs(col)}',back,pts,1,205,69)
    for name, tree, side in [('front',front,-1),('back',back,1)]:
        # Both halves use the same points. Empty chords include the other half.
        neck = [(79*math.cos(t),36+85*math.sin(t)) for t in angles(144)]
        loop(case+'/neck-'+name,tree,neck,2,-210,-71)
        for z in (17,48):
            y = 22.42-.925*z+13*side
            slot = [(y+1.95*math.cos(t),z+5.3*math.sin(t)-4.9*math.cos(t)) for t in angles(44)]
            for sign in (-1,1):
                loop(case+'/slot-'+name,tree,slot,0,158*sign,0)
        def seam(z):
            t = 22.42-.925*z
            return Vector((0,(t+38.1-math.sqrt((t-38.1)**2+102))*.5+.24*side,z))
        for z in range(-100,116,4):
            a,b = seam(z),seam(z+4)
            delta = b-a
            outward = Vector((0,delta.z,-delta.y)).normalized()*side
            for sign in (-1,1):
                axis = Vector((sign,0,0))
                probe(case+'/seam-'+name,tree,(a+b)*.5-axis*180,outward,axis,180)

def mating(case, part, other, sign):
    # Identify actual cut faces by all three vertices, not by approximate normals.
    v,n,tree = part
    z = np.arange(-208,209,4)
    t = 22.42-.925*z
    y = (t+38.1-np.sqrt((t-38.1)**2+102))*.5+.24*sign
    on_cut = np.max(abs(v[:,:,1]-np.interp(v[:,:,2],z,y)),axis=1) < .0001
    center = v.mean(1)
    on_cut &= abs(center[:,1]-np.interp(center[:,2],z,y)) < .0001
    on_cut &= -sign*n[:,1] > .7
    paired, nearest = [], []
    for tri,normal in zip(v[on_cut],n[on_cut]):
        p = Vector(tri.mean(0))
        distance = other.find_nearest(p)[3]
        nearest.append((distance,tuple(p)))
        d = Vector((0,-sign,0))
        q,m,j,length = other.ray_cast(p,d,1.)
        if q is not None and abs(q.y-np.interp(q.z,z,y)+sign*.48) < .0001:
            paired.append(abs(q.y-p.y))
    print(case,'seam side',sign,'centroids',len(nearest),'paired Y',len(paired),
          'Y range',round(min(paired),5),round(max(paired),5),'nearest',
          round(min(nearest)[0],5),round(max(nearest)[0],5),'at',min(nearest)[1],flush=True)

def show():
    for label, data in sorted(stats.items()):
        print(label,dict(data),'minima', {k:pair for (group,k),pair in lowest.items()
                                        if group==label},flush=True)
        assert data['validPlanes'] > 0
        assert not data['inner<3'] and not data['outer<3'], label
        assert data['axis']+data['badChord']+data['noChord'] == len(offsets)*data['planes']
        assert 2*data['axis'] == sum(data[k] for k in
                ('outer','inner','flareZone','flareStart','cut','oblique','miss'))

for suffix in ('','-extreme'):
    case = suffix.lstrip('-') or 'default'
    for gap in (60,50,80):
        for eye in range(6):
            prefix = f'{gap}-{eye}{suffix}'
            part = load(root/(prefix+'-front.stl'))
            front = part[2]
            if gap == 60 and eye == 0:
                rear = load(root/(prefix+'-back.stl'))
                shell_checks(case,front,rear[2])
                mating(case,part,rear[2],-1)
                mating(case,rear,front,1)
            for key in ('eye','loop'):
                points = json.loads((root/(prefix+'-'+key+'.json')).read_text())
                label = case+('/eye-'+str(eye+1) if key=='eye' else '/brow-'+str(gap))
                for side in (-1,1):
                    loop(label,front,[(x*side,-t) for x,t in points],1,-170,-22,
                         .65 if key=='loop' else 0.)
            print('checked',prefix,flush=True)
show()
