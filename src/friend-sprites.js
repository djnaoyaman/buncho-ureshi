// F3-01 illustration lookup, NOT an action, relationship, or save module. All inputs are caller-owned.
// No browser APIs, env, time, RNG, writes or dependencies.
const spriteData={
  "version": 1,
  "note": "F3-01 A visual-only contract. Pose keys are presentation keys, not gameplay state/actions. No changes to world, bird IDs, saves, or existing buncho assets.",
  "individuals": {
    "awa": {
      "name": "あわ",
      "species": "society-finch",
      "sex": "female",
      "household": "finches",
      "default": "idle",
      "portrait": "calm",
      "visuals": {
        "idle": {
          "file": "awa-idle.webp",
          "facing": "right",
          "foot": [
            0.58,
            0.86
          ],
          "displayWidth390": 76,
          "width": 688,
          "height": 390,
          "tailClearance390": 6.03
        },
        "watch": {
          "file": "awa-watch.webp",
          "facing": "right",
          "foot": [
            0.66,
            0.92
          ],
          "displayWidth390": 62,
          "width": 519,
          "height": 521,
          "tailClearance390": 4.98
        },
        "calm": {
          "file": "awa-calm.webp",
          "facing": "right",
          "foot": [
            0.56,
            0.9
          ],
          "displayWidth390": 42,
          "width": 326,
          "height": 482,
          "tailClearance390": 6.21
        }
      }
    },
    "kibi": {
      "name": "きび",
      "species": "society-finch",
      "sex": "male",
      "household": "finches",
      "default": "idle",
      "portrait": "listen",
      "visuals": {
        "idle": {
          "file": "kibi-idle.webp",
          "facing": "right",
          "foot": [
            0.45,
            0.88
          ],
          "displayWidth390": 58,
          "width": 523,
          "height": 425,
          "tailClearance390": 5.66
        },
        "tap": {
          "file": "kibi-tap.webp",
          "facing": "right",
          "foot": [
            0.42,
            0.83
          ],
          "displayWidth390": 61,
          "width": 490,
          "height": 321,
          "tailClearance390": 6.79
        },
        "listen": {
          "file": "kibi-listen.webp",
          "facing": "right",
          "foot": [
            0.53,
            0.9
          ],
          "displayWidth390": 54,
          "width": 423,
          "height": 429,
          "tailClearance390": 5.48
        }
      }
    },
    "edo-cockatiel": {
      "name": "エド",
      "species": "cockatiel",
      "sex": "male",
      "household": "cockatiel",
      "default": "side",
      "portrait": "front",
      "visuals": {
        "front": {
          "file": "edo-cockatiel-front.webp",
          "facing": "front",
          "foot": [
            0.52,
            0.92
          ],
          "displayWidth390": 58,
          "width": 408,
          "height": 688,
          "tailClearance390": 7.82
        },
        "side": {
          "file": "edo-cockatiel-side.webp",
          "facing": "left",
          "foot": [
            0.24,
            0.79
          ],
          "displayWidth390": 82,
          "width": 492,
          "height": 688,
          "tailClearance390": 24.08
        },
        "crest-up": {
          "file": "edo-cockatiel-crest-up.webp",
          "facing": "left",
          "foot": [
            0.235,
            0.86
          ],
          "displayWidth390": 85,
          "width": 473,
          "height": 556,
          "tailClearance390": 13.99
        },
        "crest-relaxed": {
          "file": "edo-cockatiel-crest-relaxed.webp",
          "facing": "left",
          "foot": [
            0.31,
            0.82
          ],
          "displayWidth390": 86,
          "width": 486,
          "height": 461,
          "tailClearance390": 14.68
        }
      }
    }
  }
};
const roster=spriteData.individuals;
const own=(object,key)=>typeof key==='string'&&Object.hasOwn(object,key);
const contextSet=new Set(['garden','visit','list','memory']);
export function guestSprite(id,pose,{context='garden',facing,available}={}){
  // The caller must supply an exact F3 NPC id, never a display name or an existing b-number.
  if(!own(roster,id)||!contextSet.has(context))return null;
  if(facing!==undefined&&!['left','right','front'].includes(facing))return null;
  const individual=roster[id];
  const primary=(context==='list'||context==='memory')?individual.portrait:individual.default;
  const key=own(individual.visuals,pose)?pose:primary;
  const selected=individual.visuals[key];
  const fallback=individual.visuals[primary];
  const availableSet=available===undefined?null:new Set(Array.isArray(available)?available:[]);
  const ready=v=>availableSet===null||availableSet.has(v.file);
  const spec=ready(selected)?selected:ready(fallback)?fallback:Object.values(individual.visuals).find(ready);
  if(!spec)return {id,name:individual.name,species:individual.species,household:individual.household,kind:'label',file:null};
  // Asymmetric face/wing markings of real individuals: never mirror artwork. Reposition the actor
  // so it faces the peer; never swap to a different response just to change direction.
  const shown=spec;
  return {id,name:individual.name,species:individual.species,household:individual.household,
    kind:'image',file:shown.file,width:shown.width,height:shown.height,
    foot:[...shown.foot],displayWidth390:shown.displayWidth390,tailClearance390:shown.tailClearance390,
    facing:shown.facing,canFaceRequested:!facing||facing===shown.facing||shown.facing==='front',mirrored:false,
    fallbackFile:fallback.file===shown.file?null:fallback.file};
}
export function guestFootLayout(spec,footX,footY,sceneWidth){
  if(spec?.kind!=='image'||![footX,footY,sceneWidth].every(Number.isFinite)||sceneWidth<=0)return null;
  const scale=Math.min(sceneWidth/390,1.2);
  const width=spec.displayWidth390*scale,height=width*spec.height/spec.width;
  return {x:footX-width*spec.foot[0],y:footY-height*spec.foot[1],width,height,
    bottomClearance:height*(1-spec.foot[1]),requiresBelow:height*(1-spec.foot[1])};
}
