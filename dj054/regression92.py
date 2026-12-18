"""Run the V9.2 Node matrix against one build. Keep large files outside Git."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / 'V9.2-Preview.html'
CHECKS = ('startup-check integration-check ui-check mesh-check print-qa-test '
          'print-qa-ui-test download-check print-e2e-test').split()
PARTS = '1 2 3 4 5 6 open smile fangs flat original extreme raw v4 custom'.split()


def cases():
    for mode in ('', 'extreme'):
        for distance in ('50', '60', '80'):
            for eye in range(6):
                yield ('viewport-check', distance, str(eye)) + ((mode,) if mode else ())
    for sample in PARTS:
        yield 'closed-check', sample
    for sample in ('flat', 'open', 'fangs'):
        yield 'closed-check', sample, 'opt'
    for test in CHECKS:
        yield (test,)


def run(folder, case):
    env = {k: v for k, v in os.environ.items() if not k.startswith('QA_')}
    env['PREVIEW_HTML'] = str(PAGE)
    log = folder / ('-'.join(case) + '.log')
    task, *args = case
    optional = bool(args and args[-1] == 'opt')
    if optional:
        args.pop()
        env['QA_INSERT'] = '1'
        env['QA_REFERENCE'] = str(folder / 'on' / 'flat-insert.stl')
    if task in ('closed-check', 'viewport-check'):
        env['QA_PARTS'] = str(folder / ('on' if optional else 'parts'))
    with log.open('w') as stream:
        result = subprocess.run(['node', f'dj054/{task}.mjs', *args], cwd=ROOT,
                                stdout=stream, stderr=subprocess.STDOUT, env=env)
    lines = log.read_text().splitlines()
    item = {'case': log.stem, 'ok': result.returncode == 0}
    if task in ('closed-check', 'viewport-check'):
        summary = next((json.loads(line) for line in reversed(lines)
                        if line.startswith('{') and '"blocked":' in line), None)
        item['summary'] = summary
        if not summary or summary['blocked']:
            item['ok'] = False
    if not item['ok']:
        print('FAIL', log.stem, *lines[-20:], sep='\n', flush=True)
    else:
        print('PASS', log.stem, flush=True)
    return item


def suite(folder, jobs):
    for d in ('parts', 'on'):
        (folder / d).mkdir()
    digest = sha256(PAGE.read_bytes()).hexdigest()
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        results = list(pool.map(lambda case: run(folder, case), cases()))
    # The download test compares the browser-generated STL to the opt-in export.
    results.append(run(folder, ('download-check', 'opt')))
    failures = [r['case'] for r in results if not r['ok']]
    warnings = sum(bool((r.get('summary') or {}).get('warning')) for r in results)
    if sha256(PAGE.read_bytes()).hexdigest() != digest:
        failures.append('preview changed during run')
    (folder / 'summary.json').write_text(json.dumps(
        dict(sha256=digest, results=results, failures=failures), indent=2))
    print(f'{len(results)} checks, {warnings} mesh warnings, failures: {failures}')
    return int(bool(failures))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jobs', type=int, default=2)
    parser.add_argument('--keep', type=Path, help='new directory outside checkout for Blender inputs and logs')
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error('jobs must be positive')
    if args.keep:
        folder = args.keep.resolve()
        if folder.is_relative_to(ROOT):
            parser.error('keep the STL samples outside the checkout')
        folder.mkdir(parents=True, exist_ok=False)
        raise SystemExit(suite(folder, args.jobs))
    with TemporaryDirectory() as temp:
        raise SystemExit(suite(Path(temp), args.jobs))
