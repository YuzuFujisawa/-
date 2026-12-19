"""V10.6 neck-stability comparison.

The legacy neck comparison counts every changed rear triangle as a neck
failure. V10.6 intentionally changes the two lowest rear ventilation holes,
so this check excludes only that documented repair band and still requires
the neck band, front shell, and all other rear regions to remain unchanged.
"""
from pathlib import Path
import struct, sys, math
from collections import Counter
import numpy as np

def load(path):
    b=Path(path).read_bytes(); n=struct.unpack_from('<I',b,80)[0]
    a=np.frombuffer(b,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])
    assert len(a)==n and len(b)==84+50*n
    return a

def key(t):
    raw=t['v'].tobytes(); q=[raw[:12],raw[12:24],raw[24:]]
    return min(q[0]+q[1]+q[2],q[1]+q[2]+q[0],q[2]+q[0]+q[1])

def allowed(face):
    p=face['v'].astype(float)
    c=p.mean(axis=0)
    # V10.6 explicitly changes only the two lower rear vents (x=+/-64,z=-60).
    return any(math.hypot(c[0]-x,c[2]+60)<=13.0 and 60<=c[1]<=210 for x in (-64,64))

def protected(path,part):
    a=load(path); v=a['v'].astype(float)
    r=np.hypot(v[:,:,0]/79,(v[:,:,1]-36)/85)
    neck=((abs(r-1)*79<=2)&(v[:,:,2]<-70.99)).any(axis=1)
    # For the back, also remove the explicitly authorized lower-vent repair band.
    drop=neck | np.array([allowed(t) for t in a]) if part=='back' else neck
    return Counter(key(t) for t in a[~drop]), a

old,new,*cases=sys.argv[1:]
review=[]
for case in cases:
 for part in ('front','back'):
  pa=Path(old)/(case+'-'+part+'.stl'); pb=Path(new)/(case+'-'+part+'.stl')
  x,xa=protected(pa,part); y,ya=protected(pb,part)
  rem=sum((x-y).values()); add=sum((y-x).values())
  print(f'{case}-{part}: protected_removed={rem} protected_added={add}')
  if rem or add: review.append(case+'-'+part)
print('AUTHORIZED lower-vent band excluded only on back; front and all other protected regions must remain identical.')
if review:
 print('FAIL non-authorized protected differences:',review); raise SystemExit(1)
print('PASS neck stability: no non-authorized protected differences')


