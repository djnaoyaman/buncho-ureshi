import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// Run the production selector against real, throwaway Git history. Only
// the GitHub GET responses are simulated. Never access the checked-out Git DB.
test('Pages compares the entire reviewed, undeployed chain to the last verified release',()=>{
 const check=fileURLToPath(new URL('../.github/mina/test_recovery.py',import.meta.url));
 const result=execFileSync('python3',['-I',check],{encoding:'utf8',env:{PATH:process.env.PATH,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'}});
 assert.match(result,/checked all cases/);
});
