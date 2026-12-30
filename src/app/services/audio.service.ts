import { effect, inject, Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SettingsService } from './settings.service';

type Track = 'orbit' | 'menu' | 'campaign';

const cues = {
  crystal: [870, 1480, .1], power: [340, 1050, .26], damage: [160, 38, .18],
  end: [320, 60, .48], record: [260, 1200, .52], launch: [90, 440, .3], level: [480, 920, .4]
};

@Injectable({providedIn:'root'})
export class AudioService {
  private settings = inject(SettingsService);
  private context?: AudioContext;
  private tracks = new Map<Track, HTMLAudioElement>();
  private fades = new Map<HTMLAudioElement, number>();
  private selected?: Track;
  private unlocked = false;
  private loaded = false;
  private foreground=true;
  private briefing = false;

  constructor() {
    const router = inject(Router);
    if(Capacitor.isNativePlatform()){
      void App.addListener('appStateChange',({isActive})=>{
        this.foreground=isActive;
        if(!isActive)void this.context?.suspend().catch(()=>{});
        else if(this.unlocked)void this.context?.resume().catch(()=>{});
        this.refresh();
      });
    }
    router.events.subscribe(event => {
      if (!(event instanceof NavigationEnd)) return;
      const page = event.urlAfterRedirects.split(/[/?#]/)[1];
      this.selected = page === 'campaign' || page === 'last-stand' ? 'campaign'
        : page === 'game' || page === 'flight' || page === 'assault' ? undefined : 'menu';
      this.refresh();
    });
    void this.settings.ready.then(() => { this.loaded = true; this.refresh(); });
    effect(() => this.refresh(this.settings.value().music));
    document.addEventListener('visibilitychange', () => this.refresh());
  }

  unlock() {
    this.unlocked = true;
    if (this.selected && this.tracks.get(this.selected)?.paused !== false) this.refresh();
    if (!window.AudioContext) return;
    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') void this.context.resume().catch(() => {});
  }

  setBriefing(active: boolean) {
    this.briefing = active;
    this.refresh();
  }

  start(restart: boolean) {
    this.selected = 'orbit';
    if (restart) {
      const track = this.tracks.get('orbit');
      if (track) track.currentTime = 0;
    }
    this.refresh();
  }

  pause() {
    if (this.selected !== 'orbit') return;
    this.selected = undefined;
    this.refresh();
  }

  private refresh(enabled = this.settings.value().music) {
    const active = enabled && this.foreground && this.loaded && this.unlocked && !document.hidden;
    if (active && this.selected && !this.tracks.has(this.selected)) {
      const track = new Audio('assets/sounds/' + this.selected + '.mp3');
      track.loop = true;
      track.volume = 0;
      this.tracks.set(this.selected, track);
    }
    for (const [name, track] of this.tracks) {
      const playing = active && name === this.selected;
      const volume = name === 'orbit' ? .22 : name === 'menu' ? .38 : this.briefing ? .16 : .36;
      cancelAnimationFrame(this.fades.get(track) ?? 0);
      if (!active || (!playing && (name === 'orbit' || track.paused))) {
        track.pause();
        track.volume = 0;
        continue;
      }
      if (playing && track.paused) void track.play().catch(() => {
        // A blocked autoplay attempt is retried on the next user gesture.
      });
      const from = track.volume;
      const start = performance.now();
      const fade = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / 550));
        track.volume = from + ((playing ? volume : 0) - from) * t;
        if (t < 1) this.fades.set(track, requestAnimationFrame(fade));
        else if (!playing) track.pause();
      };
      this.fades.set(track, requestAnimationFrame(fade));
    }
  }

  cue(name: keyof typeof cues) {
    const ctx = this.context;
    if (!this.settings.value().effects || !ctx || ctx.state !== 'running') return;
    const [from, to, length] = cues[name];
    const sound = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    sound.type = name === 'damage' ? 'triangle' : 'sine';
    sound.frequency.setValueAtTime(from, t);
    sound.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(.085, t + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    sound.connect(gain).connect(ctx.destination);
    sound.start(t);
    sound.stop(t + length);
  }
}
