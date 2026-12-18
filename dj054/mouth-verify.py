"""Blender -b -P dj054/mouth-verify.py -- v9_dir candidate_dir
Compare assembled surfaces by first intersections with probes spaced 0.2 mm.
"""
from pathlib import Path
import runpy,sys
utils=runpy.run_path(str(Path(__file__).with_name('insert-verify.py')))
old,new=map(Path,sys.argv[sys.argv.index('--')+1:][:2])
a,b=[[utils['load'](d/(prefix+'-'+part+'.stl'))[2] for part in ['front','insert']]
     for d,prefix in [(old,'60-4-flat'),(new,'flat')]]
for axis in [(0,1,0),(0,0,1)]:
    assert utils['compare'](a,b,axis)==(0,0)
