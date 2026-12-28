"""The two sealed dist artifacts, not a reconstruction of the old source, define the release diff."""
import json,os,subprocess,shutil,sys,hashlib
from pathlib import Path
from risk import tree, read, scan, file_level, tests, Page, TRACK
from publish_guard import compare
root=Path.cwd()
temp=Path(os.environ['RUNNER_TEMP'])
cfg=json.loads(Path(__file__).with_name('publication.json').read_text())
head=os.environ['GITHUB_SHA']
def snapshot(directory,parent=None):
    env=dict(os.environ,GIT_INDEX_FILE=str(temp/('mina-head' if parent else 'mina-base')),
        GIT_AUTHOR_NAME='CI',GIT_COMMITTER_NAME='CI',GIT_AUTHOR_EMAIL='ci@localhost',GIT_COMMITTER_EMAIL='ci@localhost')
    def run(*args):
        return subprocess.check_output(['git','-C',str(directory),'--git-dir',str(root/'.git'),'--work-tree',str(directory),*args],env=env,text=True).strip()
    run('read-tree','--empty')
    run('add','-f','--','dist')
    return run('commit-tree',run('write-tree'),'-m','ephemeral dist',*(['-p',parent] if parent else []))
def digest(folder):
    def checksum(p):
        assert p.is_file() and not p.is_symlink()
        with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
    return {p.relative_to(folder).as_posix():checksum(p) for p in folder.rglob('*') if p.is_file() or p.is_symlink()}
def intact(a,b):
    bad=sorted(p for p in a.keys()|b.keys() if a.get(p)!=b.get(p))
    assert not bad,('dist mismatch',len(bad),bad[:10])
def check():
    base=os.environ['BASE_SHA']
    tests()
    old=snapshot(temp/'old')
    new=snapshot(root,old)
    before,after=tree(old),tree(new)
    assert not before.keys()-after.keys(),'Published file lost'
    assert 'dist/.nojekyll' in after
    result=scan(old,new,'auto',cfg)
    report=compare(cfg,before,after,lambda ref,path:read(old if ref=='base' else new,path))
    src,dst=tree(base),tree(head)
    changed=sorted(p for p in src.keys()|dst.keys() if src.get(p)!=dst.get(p))
    assert not {p for p in src.keys()-dst.keys() if p.startswith(('src/','public/','scripts/'))}
    for p in cfg['policy']:
        assert p in src and src[p]==dst.get(p),('Measurement change requires separate approval',p)
    for p in changed:
        if p=='.github/browser-checks.json' and len(changed)>1:continue
        if p.startswith('public/') and 'dist/'+p[7:] in result['reasons']:continue
        if p.startswith('src/') and p.endswith(('.js','.css')) and p in src and p in dst and not p.startswith('src/data/'):
            prior,now=(read(ref,p).decode() for ref in (base,head))
            tier=file_level(p[4:],prior,now)
        else:tier=4
        result['reasons'][p]=tier
    result.update(base=base,head=head,level=max([result['level'],*result['reasons'].values()]))
    for p in result['html']:
        prev=Page(read(old,p).decode()) if p in before else None
        cur=Page(read(new,p).decode())
        if prev:assert cur.tracking==prev.tracking,('Tracking changed',p)
        assert cur.shape and Path(p).stat().st_size,p
    for filename,data in [('mina-risk',result),('mina-publication-report',report)]:
        (temp/(filename+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2))
    assert not result['errors'] and not report['errors'],(result['errors'][:10],report['errors'][:10])
    print('Protected sealed release files',len(before),len(after),'L',result['level'])
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:
        print('level='+str(result['level']),file=f)
        print('raster='+str(bool(result['images'])).lower(),file=f)
def replay():
    expected=digest(root/'dist')
    injected=expected.copy()
    del injected['game/index.html']
    try:intact(expected,injected)
    except AssertionError:print('Rejected injected game output loss')
    else:raise RuntimeError('Missing game went undetected')
    for i in (1,2):
        shutil.rmtree(root/'dist')
        subprocess.run(['npm','run','build'],check=True)
        intact(expected,digest(root/'dist'))
        print('Build',i,'matches all',len(expected),'sealed release files')
if __name__=='__main__':
    {'compare':check,'replay':replay}[sys.argv[1]]()
