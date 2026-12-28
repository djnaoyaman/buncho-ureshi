"""Synthetic Pages responses and a temporary git repository for each recovery case."""
import io, json, os, runpy, subprocess, tempfile, urllib.request
from pathlib import Path
from unittest.mock import patch

def git(*args):
    return subprocess.check_output(['git',*args],text=True).strip()
def commit(label):
    git('add','.')
    git('commit','-qm',label)
    return git('rev-parse','HEAD')
def simulate(case):
    with tempfile.TemporaryDirectory() as tmp:
        os.chdir(tmp)
        git('init','-q')
        git('config','user.name','local')
        git('config','user.email','test@example.invalid')
        review=Path('.github/browser-checks.json')
        review.parent.mkdir()
        review.write_text('{}')
        live=commit('live')
        parent=live
        chain=[live]
        for label in ('first','fixed'):
            review.write_text(json.dumps(dict(base=parent,tests=[label],reason=label)))
            Path(label).write_text('original test')
            Path('game.js').write_text(label)
            if case=='pipeline' and label=='first':
                Path('.github/workflows').mkdir()
                Path('.github/workflows/pages.yml').write_text('changed')
            parent=commit(label)
            chain.insert(0,parent)
        if case=='removed': Path('first').write_text('changed test')
        if case=='append': Path('first').write_text('original test plus regression')
        if case=='routing':
            Path('scripts').mkdir()
            Path('scripts/browser-scope.mjs').write_text('changed')
        Path('game.js').write_text('repair')
        if case=='ordinary': chain=[parent]
        review.write_text(json.dumps(dict(base=parent,tests=['fixed'] if case=='subset' else ['first','fixed'],
            unpublished=[] if case=='missing pin' else chain[:-1][::-1],
            productionBase=parent if case=='wrong pin' else live,reason='all changes')))
        head=commit('retry')
        if case=='extra parent':
            head=git('commit-tree',git('rev-parse','HEAD^{tree}'),'-p',parent,'-p',live,'-m','merge')
            git('update-ref','HEAD',head)
        Path('event').write_text(json.dumps({'before':parent,'after':head}))
        os.environ.update(GITHUB_REPOSITORY='djnaoyaman/buncho-ureshi',GITHUB_EVENT_PATH='event',
            GITHUB_RUN_ID='50',GITHUB_SHA=head,GITHUB_EVENT_NAME='push',GH_TOKEN='dummy')
        runs=[]
        replies={'branches/main':{'commit':{'sha':head}}}
        for i,sha in enumerate(chain):
            deployed=i==len(chain)-1
            if case=='gap' and i==1: continue
            runs.append(dict(id=i,event='push',head_branch='main',path='.github/workflows/pages.yml',
                head_sha=sha,status='in_progress' if case=='pending' and i==0 else 'completed',
                conclusion='success' if deployed else 'failure',html_url='fixture'))
            jobs={'build':'success','deploy':'success' if deployed else 'skipped',
                'verify':'success' if deployed or (i==0 and case!='failed') else 'failure',
                'verify-published-bytes':'success' if deployed and case!='bytes' else 'skipped'}
            for shard in range(1,7):
                jobs['all-node-tests (%d-of-6)'%shard]='success'
            if case=='failed' and i==0: jobs['all-node-tests (1-of-6)']='failure'
            if case=='no deploy record' and i==0: del jobs['deploy']
            if case=='attempted' and i==1: jobs['deploy']='failure'
            replies['actions/runs/'+str(i)+'/jobs?per_page=100']=dict(total_count=len(jobs),
                jobs=[dict(name=k,conclusion=v,head_sha=sha) for k,v in jobs.items()])
        replies['actions/workflows/pages.yml/runs?branch=main&per_page=100']={'workflow_runs':runs}
        def response(req,timeout):
            return io.BytesIO(json.dumps(replies[req.full_url.split('/buncho-ureshi/')[1]]).encode())
        os.environ['GITHUB_OUTPUT']='output'
        with patch.object(urllib.request,'urlopen',response):
            try: runpy.run_path(selector)
            except SystemExit as e:
                assert case not in ('recovery','ordinary','append') and e.code and not Path('output').exists(),case
            else:
                assert case in ('recovery','ordinary','append'),case
                assert Path('output').read_text().splitlines()==['base='+chain[-1],'run='+str(len(chain)-1)]
        os.chdir(start)
start=os.getcwd()
selector=str(Path(__file__).resolve().with_name('production.py'))
for case in ('ordinary','recovery','wrong pin','subset','gap','failed','attempted','pending','bytes','removed','append','routing','missing pin','pipeline','extra parent','no deploy record'):
    simulate(case)
print('checked all cases')
