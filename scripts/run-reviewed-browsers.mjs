import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
/** Each matrix lane runs the same reviewed files on exactly one engine. The
 * original direct/manual entry point continues to run both engines. */
export function reviewedBrowserArgs(files,project='',exists=existsSync){
 if(!Array.isArray(files)||!files.length||files.some(p=>!/^tests\/browser\/[a-z0-9.-]+\.spec\.js$/.test(p)||!exists(p))||new Set(files).size!==files.length)throw Error('確認済みのブラウザ検査を指定してください。');
 if(project&&project!=='chrome'&&project!=='webkit')throw Error('ChromeまたはWebKitを指定してください。');
 const projects=project?[project]:['chrome','webkit'];
 return ['playwright','test',...files,...projects.map(p=>'--project='+p),'--retries=0','--output=focused-test-results'];
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const files=JSON.parse(process.env.BROWSER_TESTS_JSON||'[]'),args=reviewedBrowserArgs(files,process.env.BROWSER_PROJECT||'');
 console.log(process.env.BROWSER_REASON||'対象の画面・保存連携を確認');
 const result=spawnSync('npx',args,{stdio:'inherit'});
 if(result.error)throw result.error;process.exit(result.status??1);
}
