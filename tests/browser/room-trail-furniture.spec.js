import {test} from '@playwright/test';
import {reviewedRoomTrail as reviewed} from '../fixtures/room-trail-browser-runner.mjs';

test(...reviewed('real build startup and furniture choice paths','boot.cjs'));
for(const width of [320,390,414]){
 test(...reviewed('48 hanging items retain realistic art, 404 fallback, tap and closure at '+width,'hanging-browser-diagnostic.cjs',p=>[p,'--width='+width]));
}
for(const suite of ['album','check','swing','bowl','start','discovery','invite','perch','caption','study-poll','ladder-poll','window-poll']){
 test(...reviewed('reviewed real source and synthetic save: '+suite,suite+'.cjs'));
}
for(const width of [320,390])for(const mode of ['normal','missing'])for(const suite of ['meal-qa','multi','bath']){
 test(...reviewed(suite+' '+width+' '+mode,suite+'.cjs',p=>[p,String(width),mode]));
}
