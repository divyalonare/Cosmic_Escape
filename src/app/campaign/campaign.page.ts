import { Component, HostListener, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { SkyComponent } from '../components/sky.component';
import { missions, chapters, position } from '../game/chapters';
import { CampaignService, medals } from './campaign.service';

import { IntroComponent } from './intro.component';

import { AudioService } from '../services/audio.service';
import { SettingsService } from '../services/settings.service';
import { levels } from './voice-levels';
import { Stage } from './actor';

const dialogue = [
  [
    ['Elias Ward', 'Arden, our launch clamps are jammed. You’re the only pilot clear of the station.'],
    ['Nova Arden', 'I can see the outer ring coming apart. Where do I go?'],
    ['ORBIT', 'Seven rocks just changed course. Veyr fighters are hiding in the debris.'],
    ['Elias Ward', 'Astra, weapons free! Clear a path for the evacuation ships.'],
    ['Lyra Chen', 'Fly below your targets. The cannons fire automatically. Catch the gold twin shot and blue shield.']
  ],
  [
    ['Lyra Chen', 'Nova, the convoy broke formation. I’ve wired your cargo bay to catch escape pods.'],
    ['Nova Arden', 'Blue lights. I see them. Leave the channel open so they can hear me.'],
    ['Lyra Chen', 'Fly straight through the blue pods. We need three before the convoy jumps.'],
    ['ORBIT', 'Intercept the red shots before they hit our transport. Four missiles ready.']
  ],
  [
    ['ORBIT', 'The recorder is picking up your call sign. The transmission is still encrypted.'],
    ['Lyra Chen', 'Four gold crystals will power the decoder. Then catch the violet beacon.'],
    ['Nova Arden', 'Nobody outside this crew knows my call sign. Who sent that message?'],
    ['ORBIT', 'The Veyr hid the crystals inside four jammers. Their Hive Sentinel guards the beacon.']
  ],
  [
    ["ORBIT","Lunar Seven is transmitting tomorrow’s warning. The voice print matches yours."],
    ["Nova Arden","I never sent that message. Get me close enough to trace it."],
    ["Lyra Chen","Blast through eight rocks, then clear the fighters. I’ll find the transmitter."]
  ],
  [
    ["Lyra Chen","Someone buried the flight logs inside five relay drones."],
    ["Nova Arden","That’s my old squadron code. Who gave them access?"],
    ["ORBIT","Destroy the relays. Recover all five cyan files and eliminate the guards."]
  ],
  [
    ["ORBIT","The logs confirm it. Helios sends signals one day into the past."],
    ["Nova Arden","Then I still have time to warn the fleet. How many drones are between us and the tower?"],
    ["Lyra Chen","Fifteen. Use the pulse to clear incoming fire. Give it time to recharge."]
  ],
  [
    ["Lyra Chen","The tower is feeding our coordinates to the invaders. Its guardian just woke up."],
    ["ORBIT","Fire the pulse to drop the shield. Hit the core before it closes."],
    ["Nova Arden","Once that tower goes dark, we follow the signal to Jupiter."]
  ],
  [
    ["ORBIT","Jupiter orbit. Two squadrons are closing on the evacuation fleet."],
    ["Nova Arden","Put us between them and the civilians. Let them chase me."],
    ["Lyra Chen","Clear both waves. I’ll trace the command ship through the storm."]
  ],
  [
    ["Lyra Chen","Three relays hold the pieces of the Helios key."],
    ["ORBIT","Collect the three gold fragments. The command ship will try to stop you."],
    ["Nova Arden","We take down that ship and bring the key home."]
  ],
  [
    ["ORBIT","Earth orbit. The transmitter is ready. Yesterday is listening."],
    ["Lyra Chen","Keep that transmitter alive for two waves. Shoot down the red bolts."],
    ["Nova Arden","I know what to say now. Nova, shut down Helios. They follow the light."]
  ],
  [
    ["Lyra Chen","She heard you. The last evacuation ship just cleared the station."],
    ["Nova Arden","Then let’s put out the light. How do I get to the core?"],
    ["ORBIT","Destroy the four anchors. Pulse the shield, then fire into the core."]
  ],
  [
    ["ORBIT","A minefield guards the passage to the flagship."],
    ["Nova Arden","I can cut through the rocks. Watch my tail."],
    ["Lyra Chen","Break twelve rocks and clear both patrols."]
  ],
  [
    ["Lyra Chen","Our scout found the relays. Now they’re chasing her."],
    ["ORBIT","Three attack waves are closing on the scout."],
    ["Nova Arden","Stay behind me. I’ll shoot down their missiles."]
  ],
  [
    ["Nova Arden","Earth is right there. Why is the gate still locked?"],
    ["Lyra Chen","Five jammers are drowning out the key."],
    ["ORBIT","Destroy the jammers and both guard formations."]
  ],
  [
    ["ORBIT","Heavy fighters have surrounded the last evacuation ship."],
    ["Nova Arden","Lyra, get those people out. I’ll take the carrier."],
    ["Lyra Chen","Two patrols first. Save your pulse for the carrier."]
  ],
  [
    ["Lyra Chen","Dawn to rear guard. We’ve lost an engine. Can you hear me?"],
    ["ORBIT","Hospital ship Dawn. Two hundred patients on board."],
    ["Nova Arden","I’m headed for Helios. Pilot, I need you to stay with Dawn."],
    ["Lyra Chen","A carrier is blocking the gate. We can’t make the jump."],
    ["ORBIT","Every fifth wave brings another carrier. Supplies are inbound."],
    ["Nova Arden","Open that gate. Then keep it open for everyone behind us."]
  ]
];

@Component({
  selector: 'app-campaign',
  imports: [Stage, IonContent, RouterLink, SkyComponent, IntroComponent],
  templateUrl: './campaign.page.html',
  styleUrl: './campaign.page.scss'
})
export class CampaignPage {
  private audio = inject(AudioService);
  readonly campaign = inject(CampaignService);
  readonly medals = medals;
  readonly endless=!!inject(ActivatedRoute).snapshot.data['endless'];
  readonly position=position;
  readonly missions = [...missions,{name:'Operation Last Stand',goal:'Hold the gate. Save a convoy every five levels.'}];
  readonly chapters = chapters;
  cleared(index: number) {
    return chapters[index].missions.filter(m => this.campaign.isCleared(m.id)).length;
  }
  readonly dialogue = dialogue;
  readonly scene = signal<'intro'|'map'|'brief'|'medals'>('map');
  readonly frame = signal(0);
  readonly titles = [
    '2247. Nova Arden patrols the Helios energy network aboard the carrier EFS Horizon.',
    '03:17. An asteroid shower splits open. Alien fighters tear through Horizon’s hangar.',
    'Lieutenant Arden, launch Astra. Hold the corridor until the civilians are clear.'
  ];
  selected = 0;
  private timer?: number;
  private visit = 0;

  async ionViewWillEnter() {
    const visit = ++this.visit;
    await Promise.all([this.campaign.ready, this.settings.ready]);
    if (visit !== this.visit) return;
    if(this.endless)this.brief(missions.length);
    else if (!this.campaign.introSeen()) this.intro();
    else this.scene.set('map');
  }
  ionViewWillLeave() { this.audio.setBriefing(false); this.stopLine(); ++this.visit; window.clearInterval(this.timer); }
  intro() {
    window.clearInterval(this.timer);
    this.frame.set(0);
    this.scene.set('intro');
    this.timer = window.setInterval(() => {
      if (this.frame() === 2) this.map();
      else this.frame.update(i => i+1);
    }, 4600);
  }
  map() {
    this.audio.setBriefing(false);
    this.stopLine();
    window.clearInterval(this.timer);
    if (this.scene() === 'intro') this.campaign.dismissIntro();
    this.scene.set('map');
  }
  brief(i: number) {
    this.audio.setBriefing(true);
    this.selected = i;
    this.frame.set(0);
    this.scene.set('brief');
    this.playLine();
  }
  next() {
    if (this.frame() >= dialogue[this.selected].length - 1) return;
    this.frame.update(i => i+1);
    this.playLine();
  }

  readonly settings = inject(SettingsService);
  readonly level = signal(0);
  private meter?: number;
  private speech?: HTMLAudioElement;
  private effect?: HTMLAudioElement;

  toggleVoice() {
    this.settings.change({ voices: !this.settings.value().voices });
    this.playLine(false);
  }

  @HostListener('document:visibilitychange')
  onVisibility() {
    if (document.hidden) this.stopLine();
  }

  private stopMeter() {
    window.clearInterval(this.meter);
    this.level.set(0);
  }

  private stopLine() {
    this.speech?.pause();
    this.effect?.pause();
    this.speech = this.effect = undefined;
    this.stopMeter();
  }

  private playLine(withEffect = true) {
    this.stopLine();
    const options = this.settings.value();
    const frame = this.frame();
    if (withEffect && options.effects && frame === 0) {
      const cue = ['breakup', 'rescue', 'decoder', 'breakup', 'decoder', 'rescue', 'breakup', 'breakup', 'decoder', 'rescue', 'decoder','breakup','rescue','decoder','breakup','rescue'][this.selected];
      this.effect = new Audio('assets/sounds/comic/' + cue + '.wav');
      this.effect.volume = .32;
      void this.effect.play().catch(error => console.warn('Comic effect unavailable', error));
    }
    if (!options.voices) return;
    const clip = 'mission-' + (this.selected + 1) + '-' + (frame + 1);
    const speech = this.speech = new Audio('assets/sounds/comic/' + clip + '.wav');
    speech.onplaying = () => {
      if (this.speech !== speech) return;
      this.stopMeter();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      this.meter = window.setInterval(() => {
        const index = Math.floor(speech.currentTime / .06);
        this.level.set(Number(levels[clip]?.[index] ?? 0));
      }, 60);
    };
    speech.onended = () => { if (this.speech === speech) this.stopMeter(); };
    void speech.play().catch(error => {
      if (this.speech !== speech) return;
      this.stopMeter();
      console.warn('Dialogue unavailable', error);
    });
  }
}
