import { AfterViewInit, Component, computed, ElementRef, HostListener, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { Capacitor } from '@capacitor/core';
import { FlightStats, GameEngine } from '../../game/engine/game-engine';
import { GAME_CONFIG } from '../../game/game-config';
import type { FlightPhase } from '../../game/models/game-state';
import { MotionService } from '../../services/motion.service';
import { StorageService } from '../../services/storage.service';
import { HapticsService } from '../../services/haptics.service';
import { SkyComponent } from '../../components/sky.component';
import { GameHudComponent } from '../../components/game-hud/game-hud.component';
import { GameOverComponent } from '../../components/game-over/game-over.component';

@Component({
  selector: 'app-game',
  providers: [MotionService],
  imports: [SkyComponent, GameHudComponent, GameOverComponent, IonContent, RouterLink],
  templateUrl: './game.page.html',
  styleUrl: './game.page.scss'
})
export class GamePage implements AfterViewInit, OnDestroy {
  @ViewChild('gameCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  private motion = inject(MotionService);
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
      if (lives > 0 && lives < this.lives()) void this.haptics.play('damage');
      this.lives.set(lives);
    }, stats => {
      if (stats.crystals > this.stats().crystals) void this.haptics.play('crystal');
      this.stats.set(stats);
    }, () => void this.finishFlight(), () => void this.haptics.play('power'));
  }

  ionViewDidEnter(): void { this.startFlight(); }

  startFlight(): void {
    if (!this.gameEngine || this.phase() === 'playing') return;
    ++this.run;
    window.clearInterval(this.timer);
    this.phase.set('countdown');
    this.newBest.set(false);
    this.countdown.set(3);
    this.resetInput();
    if (this.android) {
      void this.motion.startListening(direction => {
        this.tiltDirection = direction;
        this.updateDirection();
      }).catch(() => this.touchOnly.set(true));
    }
    this.timer = window.setInterval(() => {
      this.countdown.update(n => n - 1);
      if (this.countdown() > 0) return;
      window.clearInterval(this.timer);
      const tilt = this.android && this.motion.finishCalibration();
      this.touchOnly.set(!tilt);
      if (!tilt) void this.motion.stopListening();
      this.phase.set('playing');
      this.gameEngine?.start();
      this.updateDirection();
    }, 1000);
  }

  private async finishFlight() {
    const run = this.run;
    this.phase.set('finished');
    void this.motion.stopListening();
    const best = await this.storage.record(this.stats());
    if (run !== this.run) return;
    this.newBest.set(best);
    // One distinct end cue prevents simultaneous vibrations from cancelling each other.
    void this.haptics.play(best ? 'record' : 'end');
  }

  @HostListener('window:keydown', ['$event'])
  @HostListener('window:keyup', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft') this.leftPressed = event.type === 'keydown';
    if (event.key === 'ArrowRight') this.rightPressed = event.type === 'keydown';
    this.updateDirection();
  }

  steer(event: PointerEvent): void {
    if (!event.isPrimary || !event.buttons || this.phase() !== 'playing') return;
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
    this.leftPressed = this.rightPressed = false;
    this.tiltDirection = 0;
    this.release();
  }

  ionViewWillLeave(): void {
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
