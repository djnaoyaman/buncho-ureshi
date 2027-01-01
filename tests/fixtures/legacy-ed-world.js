// Simulate a pre-change save from a release whose founder was Ed.
// Keep the exact old identity/name metadata so same-name NPC and save tests retain their meaning.
import {createWorld as createCurrentWorld} from '../../src/engine.js';
export function createLegacyEdWorld(...args){
 const w=createCurrentWorld(...args);
 w.birds[0].name=w.birds[0].naming.assignedName='エド';
 return w;
}

