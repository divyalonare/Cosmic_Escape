import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { SkyComponent } from '../components/sky.component';
import { missions, chapters } from '../game/chapters';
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
    ['ORBIT', 'Follow the gaps. Twenty seconds to clear the debris field.']
  ],
  [
    ['Lyra Chen', 'Nova, the convoy broke formation. I’ve wired your cargo bay to catch escape pods.'],
    ['Nova Arden', 'Blue lights. I see them. Leave the channel open so they can hear me.'],
    ['Lyra Chen', 'Fly straight through the blue pods. We need three before the convoy jumps.']
  ],
  [
    ['ORBIT', 'The recorder is picking up your call sign. The transmission is still encrypted.'],
    ['Lyra Chen', 'Four gold crystals will power the decoder. Then catch the violet beacon.'],
    ['Nova Arden', 'Nobody outside this crew knows my call sign. Who sent that message?']
  ],
  [
    ['ORBIT', 'Entering lunar orbit. Four hundred kilometres to LUNAR-7.'],
    ['Nova Arden', 'Those are Federation ships. What happened here?'],
    ['Lyra Chen', 'Thirty-seven wrecks. And we just lost pressure in a fuel line.'],
    ['Nova Arden', 'Can we make it to the surface?'],
    ['ORBIT', 'Negative. Emergency fuel cells detected in the debris.'],
    ['Nova Arden', 'Mark them in gold. Lyra, seal that line.']
  ],
  [
    ['Dr. Mira Vale', 'This is Mira Vale, LUNAR-7. Keep the station dark. The archive is still outside.'],
    ['Lyra Chen', 'Vale disappeared twelve years ago. Nova, I can trace her files with a five-second scan.'],
    ['Nova Arden', 'I’ll catch the cyan files. Tell me those red nodes are dead.'],
    ['ORBIT', 'Negative. Avoid electrical nodes. Tap Scan or press S. Recharge takes twelve seconds.']
  ],
  [
    ['ORBIT', 'The archive woke the perimeter drones. Fifteen hostiles on approach.'],
    ['Lyra Chen', 'Pulse lasers online. Line up beneath each drone. Watch for the red shots.'],
    ['Nova Arden', 'I’ll use the EMP to freeze them and clear incoming fire.']
  ],
  [
    ['AEGIS-09', 'Subject Arden. You were never authorised to leave.'],
    ['Nova Arden', 'What did they do to me down there?'],
    ['AEGIS-09', 'You are the reason they found us.'],
    ['Lyra Chen', 'Stay under the hull, dodge the red sweep, then aim for the core. EMP buys four seconds.']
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
  readonly missions = missions;
  readonly chapters = chapters;
  cleared(index: number) {
    return chapters[index].missions.filter(m => m.id <= this.campaign.completed()).length;
  }
  readonly dialogue = dialogue;
  readonly scene = signal<'intro'|'map'|'brief'|'medals'>('map');
  readonly frame = signal(0);
  readonly titles = [
    '2247. Every colony depends on one chain of power stations. Helios.',
    'At 03:17, the stations beyond Jupiter go dark. Then the wave reaches Earth.',
    'Astra, this is flight control. You are the last ship out.'
  ];
  selected = 0;
  private timer?: number;
  private visit = 0;

  async ionViewWillEnter() {
    const visit = ++this.visit;
    await Promise.all([this.campaign.ready, this.settings.ready]);
    if (visit !== this.visit) return;
    if (!this.campaign.introSeen()) this.intro();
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
    if (this.selected >= 3) return;
    const options = this.settings.value();
    const frame = this.frame();
    if (withEffect && options.effects && frame === 0) {
      const cue = ['breakup', 'rescue', 'decoder'][this.selected];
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
