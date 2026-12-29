"""Identify the previous deployed build and the sealed candidate made by pages.yml."""
import os, json, time, subprocess
from pathlib import Path
from urllib.request import urlopen, Request
env=os.environ
repo=env['GITHUB_REPOSITORY']
assert repo=='djnaoyaman/buncho-ureshi'
event=json.loads(Path(env['GITHUB_EVENT_PATH']).read_text())
def api(path):
    req=Request('https://api.github.com/repos/'+repo+'/'+path,headers={'Authorization':'Bearer '+env['GH_TOKEN']})
    with urlopen(req,timeout=30) as response:
        return json.load(response)
def rev(ref):
    return subprocess.check_output(['git','rev-parse',ref],text=True).strip()
# Issue 428: exactly two reviewed strengthened test revisions in the two
# unsuccessful pushes. This promotion expires as soon as any pin changes.
# No other prior test may change, and the entire newer tests must be retained.
def retained_reviewed_test(path, older, candidate, old_sha, parent, live, review, get_blob):
    if candidate.startswith(older):
        return True
    old='83efe5ff325f8c013a73057fe92c63a804c80a87'
    new='a04f4035a24ec4d774456a5676d965a136024df0'
    base='ada4f1eef54946919d8226ea048d26b49717dd71'
    if (old_sha,parent,live)!=(old,new,base) or review.get('unpublished')!=[old,new] or review.get('recoveryApproval')!={'issue':428,'comment':8182388796}:
        return False
    approved={
        'tests/browser/room-companion.spec.js':('764f8036e30eb3266f36f726d981ea1b858f8c82','db3e23603586467348051921c2f73515622dce9c'),
        'tests/browser/home-visits.spec.js':('6ef5ff7d0943e1027e94c675c043676e73082918','1b0e6e8fca8ea194aaaee9d9872a559c242b6f4f')
    }
    if path not in approved:
        return False
    import hashlib
    def blob_sha(data):
        return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
    newer=get_blob(new+':'+path)
    return (blob_sha(older),blob_sha(newer))==approved[path] and candidate.startswith(newer)

def checked_recovery(parent, pending, live, jobs):
    # A failed push still advances main. For an explicitly reviewed retry
    # require an unbroken chain of skipped deployments, not just an ancestor.
    review_path='.github/browser-checks.json'
    review=json.loads(Path(review_path).read_text())
    if (not pending or review.get('base')!=parent or review.get('productionBase')!=live or
            not review.get('tests') or not review.get('reason')):
        raise SystemExit('Missing recovery review or production pin')
    if not any(j['name']=='verify-published-bytes' and j['conclusion']=='success'
               and j['head_sha']==live for j in jobs):
        raise SystemExit('Production byte verification required')
    def git(*args):
        return subprocess.check_output(['git',*args],text=True).strip()
    if git('show','-s','--format=%P',head)!=parent:
        raise SystemExit('Recovery must directly follow the last push')
    if review.get('unpublished')!=[r['head_sha'] for r,_ in reversed(pending)]:
        raise SystemExit('Unreviewed unpublished history')
    # Require the same pipeline and the original tests. A repair may add
    # coverage but cannot replace or remove a reviewed browser case.
    if git('diff','--name-only',parent,head,'--','.github/workflows','scripts/browser-scope.mjs',
           'scripts/run-reviewed-browsers.mjs','.github/mina/release.py',
           '.github/mina/publish_guard.py','.github/mina/risk.py','.github/mina/publication.json'):
        raise SystemExit('Recovery must preserve the publication pipeline')
    cursor=parent
    for run, evidence in pending:
        sha=run['head_sha']
        if (run['event']!='push' or run['conclusion']!='failure' or sha!=cursor or
                [j['conclusion'] for j in evidence if j['name']=='deploy']!=['skipped'] or
                any(j['head_sha']!=sha for j in evidence)):
            raise SystemExit('Unproven skipped deployment')
        passed={j['name'] for j in evidence if j['conclusion']=='success'}
        if 'build' not in passed or not all('all-node-tests (%d-of-6)'%i in passed for i in range(1,7)):
            raise SystemExit('Require the completed build and Node checks for each skipped push')
        parents=git('show','-s','--format=%P',sha).split()
        if len(parents)!=1:
            raise SystemExit('Nonlinear unpublished history')
        cursor=parents[0]
        prior=json.loads(git('show',sha+':'+review_path))
        if prior['base']!=cursor or not set(prior['tests'])<=set(review['tests']):
            raise SystemExit('Uncovered browser review')
        for path in prior['tests']:
            get_blob=lambda ref:subprocess.check_output(['git','show',ref])
            if not retained_reviewed_test(path,get_blob(sha+':'+path),Path(path).read_bytes(),sha,parent,live,review,get_blob):
                raise SystemExit('Earlier browser checks must be retained')
        if git('diff','--name-only',cursor,sha,'--','.github/workflows','.github/mina',
               'scripts/browser-scope.mjs','scripts/run-reviewed-browsers.mjs'):
            raise SystemExit('Unpublished workflow or contract change')
    if cursor!=live:
        raise SystemExit('Unpublished history does not reach production')
    print('Verified skipped pushes:',[r['id'] for r,_ in pending])
    return cursor

head=rev('HEAD')
assert head==env['GITHUB_SHA']
tip=api('branches/main')['commit']['sha']
kind=env['GITHUB_EVENT_NAME']
if kind=='pull_request':
    pr=event['pull_request']
    current=api('pulls/'+str(event['number']))
    base=pr['base']['sha']
    assert current['state']=='open' and current['base']['ref']=='main'
    assert base==tip==current['base']['sha']==rev('HEAD^1'), 'main moved'
    assert pr['head']['sha']==current['head']['sha']==rev('HEAD^2'), 'candidate moved'
elif kind=='push':
    base=event['before']
    assert head==tip==event['after'] and rev('HEAD^1')==base, 'unexpected main history'
elif kind in ('schedule','workflow_dispatch'):
    if env['GITHUB_REF']!='refs/heads/main' or head!=tip:
        raise SystemExit('Only the current main can be republished')
    base=None
else:
    raise SystemExit('Unrecognized publication event')
runs=api('actions/workflows/pages.yml/runs?branch=main&per_page=100')['workflow_runs']
pending=[]
for run in runs:
    if str(run['id'])==env['GITHUB_RUN_ID'] or run['event'] not in ('push','schedule','workflow_dispatch'):
        continue
    if run['head_branch']!='main' or run['path']!='.github/workflows/pages.yml':
        raise SystemExit('Unexpected Pages workflow')
    if run['status']!='completed':
        raise SystemExit('Other Pages release pending: '+run['html_url'])
    result=api('actions/runs/'+str(run['id'])+'/jobs?per_page=100')
    if result['total_count']!=len(result['jobs']):
        raise SystemExit('Incomplete Pages jobs')
    deployed=[j for j in result['jobs'] if j['name']=='deploy' and j['conclusion']=='success']
    if not deployed:
        pending.append((run,result['jobs']))
        continue
    if len(deployed)!=1 or run['conclusion']!='success' or deployed[0]['head_sha']!=run['head_sha']:
        raise SystemExit('Unverified last deployment: '+run['html_url'])
    if not any(j['name']=='verify' and j['conclusion']=='success' for j in result['jobs']):
        raise SystemExit('Missing native verification of the previous release')
    if base is None:
        base=run['head_sha']
    if kind=='push' and base!=run['head_sha']:
        base=checked_recovery(base,pending,run['head_sha'],result['jobs'])
    if base!=run['head_sha'] or rev(base)!=base:
        raise SystemExit('Production differs from the expected base')
    print('Production base:',base,run['html_url'],'candidate:',head)
    with open(env['GITHUB_OUTPUT'],'a') as f:
        print('base='+base,file=f)
        print('run='+str(run['id']),file=f)
    break
else:
    raise SystemExit('No successful Pages baseline')
