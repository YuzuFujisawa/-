"""Run extra width checks on a V10.4 staging directory, outside the checkout."""
from pathlib import Path
import concurrent.futures as futures
import os,json,sys,subprocess

stage=Path(sys.argv[1]).resolve()
dest=Path(sys.argv[2]).resolve()
jobs=int(sys.argv[3]) if len(sys.argv)>3 else 4
dest.mkdir()
def task(spec):
    mm,lite,name=spec
    folder=dest/(str(mm)+('-lite' if lite else ''))
    folder.mkdir(exist_ok=True)
    env={k:v for k,v in os.environ.items() if not k.startswith('QA_')}
    env.update(QA_WIDTH=str(mm),QA_PARTS=str(folder),QA_REDUCE=str(int(lite)))
    if name.startswith('60-'):
        call=['viewport-check.mjs',*name.split('-')]
    elif name=='download':
        call=['download-check.mjs']
        env['WIDTH_REFERENCE']=str(folder)
    else:call=['closed-check.mjs',name]
    result=subprocess.run(['node',str(stage/'dj054'/call[0]),*call[1:]],cwd=stage,
                          env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    (folder/(name+'.log')).write_bytes(result.stdout)
    lines=result.stdout.decode('utf8',errors='replace').splitlines()
    summary=next((json.loads(s) for s in reversed(lines) if s.startswith('{') and '"blocked":' in s),None)
    ok=result.returncode==0 and (name=='download' or (summary and not summary['blocked']))
    print('PASS' if ok else 'FAIL',spec,lines[-1] if ok and name=='download' else '',flush=True)
    return dict(width=mm,lite=lite,name=name,ok=bool(ok),summary=summary)

specs=[]
for mm in [4,8]:
    specs.extend((mm,False,n) for n in 'extreme 1 positive mixed reverse custom open flat fangs'.split())
    specs.extend((mm,False,f'60-{i}-extreme') for i in range(1,6))
    specs.extend((mm,True,n) for n in ['extreme','flat'])
with futures.ThreadPoolExecutor(max_workers=jobs) as pool:
    rows=list(pool.map(task,specs))
    rows.extend(pool.map(task,[(k,l,'download') for k in (4,8) for l in (False,True)]))
(dest/'matrix.json').write_text(json.dumps(rows,indent=2),encoding='utf8')
assert all(r['ok'] for r in rows)
