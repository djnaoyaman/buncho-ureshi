import {test} from '@playwright/test';
import {reviewedRoomTrail as reviewed} from '../fixtures/room-trail-browser-runner.mjs';

test(...reviewed('real build startup and furniture choice paths','boot.cjs'));
for(const width of [320,390,414]){
 test(...reviewed('48 hanging items retain realistic art, 404 fallback, tap and closure at '+width,'hanging-browser-diagnostic.cjs',p=>[p,'--width='+width]));
}
for(const suite of ['check','swing','start','perch','caption','study-poll','ladder-poll','window-poll']){
 test(...reviewed('reviewed real source and synthetic save: '+suite,suite+'.cjs'));
}
for(const width of [320,390])for(const mode of ['normal','missing']){
 test(...reviewed('reviewed real source and synthetic save: discovery '+width+' '+mode,'discovery.cjs',p=>[p,String(width),mode]));
}
for(const width of [320,390])for(const mode of ['normal','missing']){
 test(...reviewed('reviewed real source and synthetic save: album '+width+' '+mode,'album.cjs',p=>[p,String(width),mode]));
}
for(const swap of [false,true])for(const width of [320,390]){
 test(...reviewed('reviewed real source and synthetic save: bowl '+swap+' '+width,'bowl.cjs',p=>[p,String(swap),String(width)]));
}
for(const width of [320,390])for(const mode of ['normal','furniture','missing']){
 test(...reviewed('reviewed real source and synthetic save: invite '+width+' '+mode,'invite.cjs',p=>[p,String(width),mode]));
}
for(const width of [320,390])for(const mode of ['normal','missing'])for(const suite of ['meal-qa','multi','bath']){
 test(...reviewed(suite+' '+width+' '+mode,suite+'.cjs',p=>[p,String(width),mode]));
}

