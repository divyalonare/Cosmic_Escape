import { AfterViewInit, Component, computed, ElementRef, HostListener, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, Platform } from '@ionic/angular';
import { App } from '@capacitor/app';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { StatusBar } from '@capacitor/status-bar';
import { SettingsService } from '../../services/settings.service';
import { AudioService } from '../../services/audio.service';
import { PauseMenuComponent } from '../../components/pause-menu/pause-menu.component';
import { Capacitor } from '@capacitor/core';
import { FlightStats, GameEngine } from '../../game/engine/game-engine';
import { GAME_CONFIG } from '../../game/game-config';
import type { FlightPhase } from '../../game/models/game-state';
import {display} from '../../game/display';
import { MotionService } from '../../services/motion.service';
import { StorageService } from '../../services/storage.service';
import { HapticsService } from '../../services/haptics.service';
import { SkyComponent } from '../../components/sky.component';
import { GameHudComponent } from '../../components/game-hud/game-hud.component';
import { GameOverComponent } from '../../components/game-over/game-over.component';

import { archives } from '../../game/mission';
import { Stage } from '../../campaign/actor';
import { ActivatedRoute } from '@angular/router';
import { CampaignService } from '../../campaign/campaign.service';
@Component({
  selector: 'app-game',
  providers: [MotionService],
  imports: [Stage, SkyComponent, GameHudComponent, GameOverComponent, PauseMenuComponent, IonContent, RouterLink],
  templateUrl: './game.page.html',
  styleUrls: ['./game.page.scss', './results.scss']
})
export class GamePage implements AfterViewInit, OnDestroy {
  @ViewChild('gameCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  readonly campaign = inject(CampaignService);
  readonly missionId = Number(inject(ActivatedRoute).snapshot.data['mission'] ?? 0);
  readonly archives = archives;
  readonly closing = signal(0);
  readonly transmission = this.missionId === 7 ? [
    ['Elias Ward', 'Destroy those files, Nova. Twelve years ago you were the first person to hear them.'],
    ['Nova Arden', 'Elias? Come back. ORBIT, what are those lights beyond Jupiter?'],
    ['ORBIT', 'Hundreds of signals. All moving towards Earth.']
  ] : this.missionId === 6 ? [
    ['Lyra Chen', 'All fifteen down. The last one sent a command below the surface.'],
    ['ORBIT', 'Lunar defence platform AEGIS-09 is rising from the crater.'],
    ['AEGIS-09', 'Subject Arden identified. Seal the perimeter.']
  ] : this.missionId === 5 ? [
    ['Lyra Chen', 'The roster confirms it. Vale led Project ECLIPSE. Her team made first contact.'],
    ['ORBIT', 'Evacuation ordered twelve years ago. One test subject remained on the station.'],
    ['Nova Arden', 'That’s my name. Why was I on the Moon?']
  ] : [
    ['Lyra Chen', 'Fuel line sealed. We have enough for the trip home.'],
    ['ORBIT', 'Incoming transmission from LUNAR-7. No identification.'],
    ['Unknown signal', 'If anyone can hear this… do not activate the station.']
  ];
  readonly awards = signal<string[]>([]);
  get mission() { return this.gameEngine?.mission; }
  private motion = inject(MotionService);
  readonly settings = inject(SettingsService);
  private audio = inject(AudioService);
  private platform = inject(Platform);
  private visible = false;
  private continuing = false;
  private back?: { unsubscribe(): void };
  private appListener?: ReturnType<typeof App.addListener>;
  readonly haptics = inject(HapticsService);
  readonly storage = inject(StorageService);
  private gameEngine?: GameEngine;
  private timer?: number;
  private run = 0;
  private leftPressed = false;
  private rightPressed = false;
  private tiltDirection = 0;
  private touchDirection = 0;

  readonly android = Capacitor.getPlatform() === 'android';
  readonly phase = signal<FlightPhase>('countdown');
  readonly countdown = signal(3);
  readonly touchOnly = signal(false);
  readonly newBest = signal(false);
  readonly lives = signal(GAME_CONFIG.player.lives);
  readonly stats = signal<FlightStats>({ score: 0, seconds: 0, crystals: 0, level: 1, active: [] });
  readonly time = computed(() => {
    const seconds = this.stats().seconds;
    return [Math.floor(seconds / 60), seconds % 60]
      .map(value => String(value).padStart(2, '0')).join(':');
  });

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(canvas.width / GAME_CONFIG.width, 0, 0, canvas.height / GAME_CONFIG.height, 0, 0);
    this.gameEngine = new GameEngine(ctx, lives => {
      if (lives > 0 && lives < this.lives()) this.feedback('damage');
      this.lives.set(lives);
    }, stats => {
      if ((stats.defeated ?? 0) > (this.stats().defeated ?? 0)) this.audio.cue('damage');
      if (stats.crystals > this.stats().crystals) this.feedback('crystal');
      if (stats.level > this.stats().level) this.audio.cue('level');
      this.stats.set(stats);
    }, () => void this.finishFlight(), () => this.feedback('power'));
  }

  private feedback(event: 'damage' | 'power' | 'crystal' | 'record' | 'end') {
    if (this.settings.value().vibration) void this.haptics.play(event);
    this.audio.cue(event);
  }

  async ionViewDidEnter() {
    this.visible = true;
    this.continuing = false;
    this.back = this.platform.backButton.subscribeWithPriority(10, next => {
      if (this.phase() === 'playing' || this.phase() === 'countdown') this.pause();
      else next();
    });
    if (this.settings.native) {
      this.appListener = App.addListener('appStateChange', state => {
        if (!state.isActive) this.pause();
      });
    }
    if (this.android) {
      void ScreenOrientation.lock({orientation:'portrait'}).catch(() => {});
      void StatusBar.hide().catch(() => {});
    }
    await this.settings.ready;
    if(!this.visible)return;
    const canvas=this.canvasRef.nativeElement;
    const {scale,fps}=display(this.settings.value().graphics,canvas.clientWidth,devicePixelRatio,GAME_CONFIG.width);
    canvas.width=GAME_CONFIG.width*scale;
    canvas.height=GAME_CONFIG.height*scale;
    canvas.getContext('2d')?.setTransform(scale,0,0,scale,0,0);
    this.gameEngine?.clock.reset(fps);
    if (document.hidden) this.pause();
    if (this.visible && this.phase() !== 'paused') this.startFlight();
  }

  @HostListener('document:visibilitychange')
  onVisibility() { if (document.hidden) this.pause(); }

  pause() {
    if (!this.visible || this.phase() === 'finished' || this.phase() === 'paused') return;
    if (this.phase() === 'playing') this.continuing = true;
    window.clearInterval(this.timer);
    this.gameEngine?.stop();
    this.audio.pause();
    this.resetInput();
    void this.motion.stopListening();
    this.phase.set('paused');
  }

  resumeFlight() { this.startFlight(this.continuing); }

  startFlight(resume = false): void {
    if (!this.gameEngine || this.phase() === 'playing') return;
    ++this.run;
    this.continuing = resume;
    if (!resume) this.stats.set({ score:0, seconds:0, crystals:0, level:1, active:[] });
    window.clearInterval(this.timer);
    this.phase.set('countdown');
    this.newBest.set(false);
    this.countdown.set(3);
    this.resetInput();
    const options = this.settings.value();
    if (this.settings.steering) {
      void this.motion.startListening(direction => {
        this.tiltDirection = direction;
        this.updateDirection();
      }, options.sensitivity).catch(() => this.touchOnly.set(true));
    }
    this.timer = window.setInterval(() => {
      this.countdown.update(n => n - 1);
      if (this.countdown() > 0) return;
      window.clearInterval(this.timer);
      const tilt = this.settings.steering && this.motion.finishCalibration();
      this.touchOnly.set(!tilt);
      if (!tilt) void this.motion.stopListening();
      this.phase.set('playing');
      if (resume) this.gameEngine?.resume();
      else this.gameEngine?.start(options.motionEffects && !matchMedia('(prefers-reduced-motion: reduce)').matches, this.missionId);
      this.audio.start(!resume);
      this.audio.cue('launch');
      this.updateDirection();
    }, 1000);
  }

  private async finishFlight() {
    const run = this.run;
    this.closing.set(0);
    this.phase.set('finished');
    this.audio.pause();
    void this.motion.stopListening();
    if (this.mission) {
      this.awards.set(this.campaign.award(this.mission));
      this.feedback(this.mission.won ? 'record' : 'end');
      return;
    }
    const best = await this.storage.record(this.stats());
    if (run !== this.run) return;
    this.newBest.set(best);
    // One distinct end cue prevents simultaneous vibrations from cancelling each other.
    this.feedback(best ? 'record' : 'end');
  }

  @HostListener('window:keydown', ['$event'])
  @HostListener('window:keyup', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (!this.visible) return;
    if (((this.missionId === 5 && event.code === 'KeyS') || (this.missionId >= 6 && event.code === 'KeyE')) && event.type === 'keydown' && !event.repeat && !event.ctrlKey && !event.metaKey) this.scan();
    if (event.key === 'Escape' && event.type === 'keydown' && !event.repeat) {
      if (this.phase() === 'paused') this.resumeFlight();
      else this.pause();
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.altKey || event.ctrlKey || event.metaKey) {
      if (event.type === 'keydown') return;
    } else event.preventDefault();
    const down = event.type === 'keydown';
    if (event.key === 'ArrowLeft') this.leftPressed = down;
    else this.rightPressed = down;
    if (down && !event.repeat && !this.touchDirection) {
      this.gameEngine?.beginKeyPress(Number(this.rightPressed) - Number(this.leftPressed));
    }
    this.updateDirection();
  }

  scan() {
    if (this.phase() === 'playing' && this.gameEngine?.scan()) this.feedback('power');
  }

  steer(event: PointerEvent): void {
    if (!event.isPrimary || !event.buttons || this.phase() !== 'playing') return;
    this.gameEngine?.cancelKeyPress();
    const field = event.currentTarget as HTMLElement;
    if (event.type === 'pointerdown') field.setPointerCapture(event.pointerId);
    const bounds = field.getBoundingClientRect();
    this.touchDirection = event.clientX < bounds.left + bounds.width / 2 ? -1 : 1;
    this.updateDirection();
  }

  release(): void {
    this.touchDirection = 0;
    this.updateDirection();
  }

  private updateDirection(): void {
    const keyboard = Number(this.rightPressed) - Number(this.leftPressed);
    this.gameEngine?.setDirection(this.touchDirection || keyboard || this.tiltDirection);
  }

  @HostListener('window:blur')
  resetInput(): void {
    this.gameEngine?.cancelKeyPress();
    this.leftPressed = this.rightPressed = false;
    this.tiltDirection = 0;
    this.release();
  }

  ionViewWillLeave(): void {
    if (!this.visible) return;
    this.visible = false;
    this.back?.unsubscribe();
    this.audio.pause();
    void this.appListener?.then(listener => listener.remove()).catch(() => {});
    this.appListener = undefined;
    if (this.android) {
      void ScreenOrientation.unlock().catch(() => {});
      void StatusBar.show().catch(() => {});
    }
    ++this.run;
    window.clearInterval(this.timer);
    this.phase.set('countdown');
    this.countdown.set(3);
    void this.motion.stopListening();
    this.resetInput();
    this.gameEngine?.stop();
  }

  ngOnDestroy(): void { this.ionViewWillLeave(); }
}
