import {test} from '@playwright/test';
import {reviewedRoomTrail as reviewed} from '../fixtures/room-trail-browser-runner.mjs';

for(const width of [320,390])for(const source of ['e2','e3']){
 test(...reviewed('compare two memories and revisit either '+width+' '+source,'trial.cjs',p=>[String(width),source,p],{world:true}));
}
for(const width of [320,390])for(const mode of ['water','birds','empty','keep','invalid','stale','conflict','quota','missing-logo','layer','restored']){
 test(...reviewed('water memories preserve undo and prior raw save '+width+' '+mode,'water.cjs',p=>[String(width),mode,p],{world:true}));
}
for(const scenario of [
 '320-water-keep','390-birds-apply-undo-return','320-archive-water','390-v25-birds',
 '320-revision-change','390-replaced-world','320-invalid-prior','390-two-water-mirror-selection',
 '390-older-tab-draft-change','320-capacity-write-failure','390-rotate-confirm-undo-reload'
]){
 test(...reviewed('comparison workshop actual roundtrip '+scenario,'comparison-workshop-roundtrip.cjs',()=>[scenario]));
}
