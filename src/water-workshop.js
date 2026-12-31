import {openGameStore} from './game-store.js';
import {preparePairWaterCard,decidePairWaterCard} from './garden-pair-water-card.js';

// Always read a validated snapshot. No polling, migration, or world transaction.
export async function readWaterDiary() {
  const store=await openGameStore();
  try {
    if(store.mode==='memory')return null;
    const w=JSON.parse(await store.exportSnapshot());
    if(w.guestFriendships?.active||w.field?.place==='friend'||w.encounters?.raptor?.active)return null;
    return w;
  } finally {store.close();}
}
export {preparePairWaterCard,decidePairWaterCard};
