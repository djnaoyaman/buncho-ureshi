"""Identify the previous deployed build and the sealed candidate made by pages.yml."""
import os, json, time, subprocess
from pathlib import Path
from urllib.request import urlopen, Request
env=os.environ
repo=env['GITHUB_REPOSITORY']
assert repo=='djnaoyaman/buncho-ureshi'
payload=json.loads(Path(env['GITHUB_EVENT_PATH']).read_text())
def api(path):
    req=Request('https://api.github.com/repos/'+repo+'/'+path,headers={'Authorization':'Bearer '+env['GH_TOKEN']})
    with urlopen(req,timeout=30) as response:
        return json.load(response)
def rev(ref):
    return subprocess.check_output(['git','rev-parse',ref],text=True).strip()
def live_run(base,head):
    runs=api('actions/workflows/pages.yml/runs?branch=main&per_page=30')['workflow_runs']
    for run in runs:
        if run['event'] not in ('push','workflow_dispatch') or run['head_sha']==head:continue
        jobs=api('actions/runs/'+str(run['id'])+'/jobs?per_page=100')['jobs']
        deploy=next((j for j in jobs if j['name']=='deploy'),None)
        if not deploy or deploy['conclusion']!='success':continue
        assert run['head_sha']==base and run['conclusion']=='success',run['html_url']
        assert any(j['name']=='verify' and j['conclusion']=='success' for j in jobs)
        print('Production base:',base,run['html_url'],'candidate:',head)
        return run
    raise SystemExit('No matching deployed base')
def main():
    head=rev('HEAD')
    assert head==env['GITHUB_SHA']
    tip=api('branches/main')['commit']['sha']
    if env['GITHUB_EVENT_NAME']=='pull_request':
        pr=payload['pull_request']
        current=api('pulls/'+str(payload['number']))
        base=pr['base']['sha']
        assert current['state']=='open' and current['base']['ref']=='main'
        assert base==tip==current['base']['sha']==rev('HEAD^1')
        assert pr['head']['sha']==current['head']['sha']==rev('HEAD^2')
    else:
        base=payload['before']
        assert head==tip==payload['after'] and rev('HEAD^1')==base
    run=live_run(base,head)
    with open(env['GITHUB_OUTPUT'],'a') as f:
        print('base='+base,file=f)
        print('run='+str(run['id']),file=f)
if __name__=='__main__':main()
