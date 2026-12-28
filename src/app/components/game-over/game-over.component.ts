import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { signal } from '@angular/core';
import { Share } from '@capacitor/share';
import { LEVELS } from '../../game/game-config';
import type { FlightStats } from '../../game/engine/game-engine';

@Component({
  selector: 'app-game-over',
  imports: [RouterLink],
  template: `
    <section>
      <h1>Game over</h1>
      @if (newBest()) { <p role="status">✦ New personal best</p> }
      <strong>{{ stats().score }} points</strong>
      <dl>
        <dt>Survival time</dt><dd>{{ time() }}</dd>
        <dt>Level {{ stats().level }}</dt><dd>{{ levels[stats().level - 1].name }}</dd>
        <dt>Crystals</dt><dd>{{ stats().crystals }}</dd>
        <dt>Best score</dt><dd>{{ best() }}</dd>
      </dl>
      @if (unsaved()) { <p>Records available this session only.</p> }
      <button (click)="replay.emit()">Play again</button>
      <button class="share" (click)="share()">Share score</button>
      <div role="status">{{ message() }}</div>
      <a routerLink="/home">Main menu</a>
    </section>`,
  styles: [`
    :host { position:absolute; inset:0; display:flex; overflow:auto; background:#080d0edd; }
    section { width:min(80vw,300px); margin:auto; padding:24px 0; text-align:center; }
    h1 { font:36px Georgia,serif; margin:0 0 20px; }
    strong { font:28px Georgia,serif; color:#f0e5cf; }
    p { color:#e2bd78; }
    dl { display:grid; grid-template-columns:1fr auto; gap:12px; text-align:left;
      padding:20px 0; margin:24px 0; border-block:1px solid #47525f; color:#d2d9e2; }
    dd { font-variant-numeric:tabular-nums; text-align:right; }
    button { width:100%; padding:14px; background:#c9b188; color:#101116; border-radius:7px; font:600 17px Georgia,serif; }
    a { display:block; color:#e2d4bb; padding:16px; }
    .share { margin:10px 0; color:#e2d4bb; background:#24394c; }
    div { user-select:text; }
  `]
})
export class GameOverComponent {
  readonly stats = input.required<FlightStats>();
  readonly levels = LEVELS;
  readonly time = input.required<string>();
  readonly best = input.required<number>();
  readonly newBest = input.required<boolean>();
  readonly unsaved = input.required<boolean>();
  readonly replay = output<void>();
  readonly message = signal('');

  async share() {
    const { score, level, crystals } = this.stats();
    const text = `Cosmic Escape · ${score} points · Level ${level} · ${this.time()} · ${crystals} crystals`;
    this.message.set('');
    try {
      if ((await Share.canShare()).value) {
        await Share.share({ title: 'Cosmic Escape', text, dialogTitle: 'Share score' });
      } else {
        await navigator.clipboard.writeText(text);
        this.message.set('Score copied');
      }
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) this.message.set(text);
    }
  }
}
