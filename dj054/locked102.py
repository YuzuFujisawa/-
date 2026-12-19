"""Independent protection check, not a mask used by the reducer."""
import sys
from pathlib import Path
import numpy as np
def protected(path,front):
    a=np.fromfile(path,offset=84,dtype=[('n','<f4',3),('v','<f4',(3,3)),('a','<u2')])['v']
    x,y,z=a.astype(float).transpose(2,0,1)
    x=abs(x)
    levels=np.arange(-208,209,4)
    t=22.42-.925*levels
    seam=np.interp(z,levels,(t+38.1-np.sqrt((t-38.1)**2+102))*.5)
    fixed=(abs(y-seam)<4)|((z< -70.99)&(abs(np.hypot(x/79,(y-36)/85)-1)*79<=2))
    if front:
        fixed|=((x<88)&(y< -25)&(z< -3)&(z> -78))|((x<42)&(z< -70)&(y< -64))
        fixed|=(x>80)&(y> -18)&(z> -95)&(z<10)
    else:
        for col in range(3):
            for row in range(5):
                if col==2 and row==4:continue
                fixed|=(y>68)&((x-32*col)**2+(z+60-35*row)**2<100)
    return np.sort(a[fixed.any(1)].copy().reshape(-1,9).view('V36').ravel())
base,compact,*cases=sys.argv[1:]
for case in cases:
    for part in ('front','back','insert'):
        file=case+'-'+part+'.stl'
        a,b=[Path(d)/file for d in [base,compact]]
        if part=='insert':
            if a.exists() or b.exists():assert a.read_bytes()==b.read_bytes()
            continue
        x,y=(protected(p,part=='front') for p in [a,b])
        assert len(x) and np.array_equal(x,y),file
        print(file,len(x),'protected facets unchanged')
