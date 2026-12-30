import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { Mission } from '../game/mission';

import { canFly, readProgress, storyOrder } from '../game/chapters';

export const medals = [
  { name: 'First Contact', hint: 'Defeat the Veyr commander', xp: 50 },
  { name: 'Safe Passage', hint: 'Recover three rescue pods', xp: 100 },
  { name: 'No One Left', hint: 'Rescue the first three pods without missing one', xp: 150 },
  { name: 'Untouchable', hint: 'Win any mission without taking damage', xp: 100 },
  { name: 'First Responder', hint: 'Complete Broken Sky', xp: 200 },
  { name: 'Moonwalker', hint: 'Reach LUNAR-7', xp: 150 },
  { name: 'Lost Archives', hint: 'Recover the five LUNAR-7 files', xp: 200 },
  { name: 'First Strike', hint: 'Destroy the drone patrol', xp: 250 },
  { name: 'Guardian Breaker', hint: 'Defeat AEGIS-09', xp: 500 },
  { name: 'Untouched', hint: 'Win a combat mission without damage', xp: 300 },
  { name: 'Sharpshooter', hint: 'Destroy 20 drones across successful missions', xp: 150 },
  { name:'Keyholder',hint:'Recover the Helios key',xp:350 },
  { name:'Yesterday’s Echo',hint:'Send the warning',xp:400 },
  { name:'Homecoming',hint:'Shut down Helios',xp:600 }
];
const legacyKey = 'cosmic-escape.broken-sky.v1';
const key = 'cosmic-escape.campaign.v2';

@Injectable({providedIn:'root'})
export class CampaignService {
  private readonly cleared=signal<number[]>([]);
  isCleared(id:number){return this.cleared().includes(id);}
  unlocked(id:number){return this.isCleared(id) || canFly(id,this.completed());}
  private kills = 0;
  readonly completed = signal(0);
  readonly earned = signal<number[]>([]);
  readonly introSeen = signal(false);
  readonly unavailable = signal(false);
  readonly xp = computed(() => this.earned().reduce((sum, id) => sum + medals[id].xp, 0));
  readonly ready = this.load();
  private queue = this.ready;

  private async load() {
    try {
      const current = await Preferences.get({ key });
      const legacy = current.value === null;
      const raw = current.value ?? (await Preferences.get({ key: legacyKey })).value;
      if (raw === null) return;
      const data = readProgress(raw, legacy, medals.length);
      const kills = JSON.parse(raw).kills;
      this.kills = Number.isSafeInteger(kills) && kills >= 0 ? kills : 0;
      // Preserve cleared original missions without awarding the newly inserted ones.
      const saved=JSON.parse(raw).cleared;
      const original=Array.isArray(saved)?saved:[];
      const ids=storyOrder.slice(0,data.completed).map(m=>m.id);
      if(data.completed>=8){
        for(const id of [9,10,11]){
          if(!original.includes(id))break;
          if(!ids.includes(id))ids.push(id);
        }
      }
      this.cleared.set(ids);
      this.completed.set(data.completed);
      this.earned.set(data.earned);
      this.introSeen.set(data.introSeen);
      if (legacy) await Preferences.set({ key, value: this.snapshot() });
    } catch { this.unavailable.set(true); }
  }

  private snapshot() {
    const cleared = this.cleared();
    return JSON.stringify({ cleared, kills: this.kills, earned: this.earned(), introSeen: this.introSeen() });
  }

  private save() {
    const value = this.snapshot();
    this.queue = this.queue.then(() => Preferences.set({key,value})).catch(() => this.unavailable.set(true));
  }

  dismissIntro() { this.introSeen.set(true); this.save(); }

  award(mission: Pick<Mission,'id'|'won'|'damaged'|'missed'> & {combat?:{kills:number}}): string[] {
    if (!mission.won || !this.unlocked(mission.id)) return [];
    this.kills += mission.combat?.kills ?? 0;
    const qualifies = [mission.id===1, mission.id===2, mission.id===2 && !mission.missed, !mission.damaged, mission.id===3, mission.id===4, mission.id===5, mission.id===6, mission.id===7, (mission.id===6 || mission.id===7) && !mission.damaged, this.kills >= 20, mission.id===9, mission.id===10, mission.id===11];
    const fresh = medals.flatMap((_,i) => qualifies[i] && !this.earned().includes(i) ? [i] : []);
    if(!this.isCleared(mission.id))this.cleared.update(ids=>[...ids,mission.id]);
    const next=storyOrder.findIndex(m=>!this.isCleared(m.id));
    this.completed.set(next<0?storyOrder.length:next);
    this.earned.update(old => [...old, ...fresh]);
    this.save();
    return fresh.map(i => medals[i].name + ' · +' + medals[i].xp + ' XP');
  }
}

export async function unlocked(id: number) {
  const campaign = inject(CampaignService);
  const router = inject(Router);
  await campaign.ready;
  return campaign.unlocked(id) || router.parseUrl('/campaign');
}
