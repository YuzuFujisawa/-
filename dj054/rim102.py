"""Blender -- PARTS. Diagnose short seam chords and the 9 mm neck misses."""
from pathlib import Path
import sys,runpy
from collections import Counter
root=Path(sys.argv[sys.argv.index('--')+1])
src=Path(__file__).with_name('edge-sections92.py')
code=src.read_text(encoding='utf8').split("for suffix in ('','-extreme'):")[0]
events=Counter()
def short(label,p,q,n,m,chord):
    d=min(abs(math.hypot(a.x/79,(a.y-36)/85)-1)*79 for a in [p,q])
    kind='near neck' if d<=1.25 and min(p.z,q.z)<-71 else 'elsewhere'
    events[label,kind,'opposing' if n.dot(m)<=-.95 else 'angled']+=1
    print('short',label,round(chord,5),kind,'dot',round(n.dot(m),4),'z',round(p.z,3))
def missing(label,tree,origin,direction,normal):
    if '/neck-' not in label:return
    hit,target,idx,d=tree.ray_cast(origin+direction*.0001,direction,200)
    events[label,'extended',('miss' if hit is None else ('same surface' if d<.0001 else 'beyond 9' if d>8.999 else 'other'))]+=1
a="if '/seam-' in label and chord+epsilon < 3:"
b="data['miss'] += 1"
assert code.count(a)==code.count(b)==1
code=code.replace(a,a+"\n            short(label,p,q,n,m,chord+epsilon)").replace(b,b+"\n                missing(label,tree,origin,direction,normal)")
exec(compile(code,str(src),'exec'))
for name in ('1','extreme'):
    shell_checks(name,*[load(root/(name+'-'+k+'.stl'))[2] for k in ('front','back')])
for k,v in sorted(events.items()):print(k,v)
