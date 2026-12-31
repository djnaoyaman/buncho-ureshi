import {test} from '@playwright/test';
import {reviewedRoomTrail as reviewed} from '../fixtures/room-trail-browser-runner.mjs';

for(const suite of ['studio-draft-exit-browser','exit','legacy','tabs','cancel-write','lifecycle-resume']){
 test(...reviewed('reviewed synthetic studio persistence '+suite,suite+'.cjs'));
}
for(const suite of ['observed','input','field-restore']){
 test(...reviewed('reviewed synthetic studio persistence '+suite,suite+'.cjs',()=>[]));
}
for(const suite of ['history-return','stale-route-consent']){
 test(...reviewed('reviewed history and save ownership '+suite,suite+'.cjs',p=>['.',p]));
}
