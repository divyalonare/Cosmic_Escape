import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { Mission, missions } from '../game/mission';

import { canFly, readProgress } from '../game/chapters';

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
      this.completed.set(data.completed);
      this.earned.set(data.earned);
      this.introSeen.set(data.introSeen);
      if (legacy) await Preferences.set({ key, value: this.snapshot() });
    } catch { this.unavailable.set(true); }
  }

  private snapshot() {
    const cleared = missions.slice(0, this.completed()).map(m => m.id);
    return JSON.stringify({ cleared, kills: this.kills, earned: this.earned(), introSeen: this.introSeen() });
  }

  private save() {
    const value = this.snapshot();
    this.queue = this.queue.then(() => Preferences.set({key,value})).catch(() => this.unavailable.set(true));
  }

  dismissIntro() { this.introSeen.set(true); this.save(); }

  award(mission: Pick<Mission,'id'|'won'|'damaged'|'missed'> & {combat?:{kills:number}}): string[] {
    if (!mission.won || !canFly(mission.id, this.completed())) return [];
    this.kills += mission.combat?.kills ?? 0;
    const qualifies = [mission.id===1, mission.id===2, mission.id===2 && !mission.missed, !mission.damaged, mission.id===3, mission.id===4, mission.id===5, mission.id===6, mission.id===7, (mission.id===6 || mission.id===7) && !mission.damaged, this.kills >= 20, mission.id===9, mission.id===10, mission.id===11];
    const fresh = medals.flatMap((_,i) => qualifies[i] && !this.earned().includes(i) ? [i] : []);
    this.completed.update(old => Math.max(old, mission.id));
    this.earned.update(old => [...old, ...fresh]);
    this.save();
    return fresh.map(i => medals[i].name + ' · +' + medals[i].xp + ' XP');
  }
}

export async function unlocked(id: number) {
  const campaign = inject(CampaignService);
  const router = inject(Router);
  await campaign.ready;
  return canFly(id, campaign.completed()) || router.parseUrl('/campaign');
}
