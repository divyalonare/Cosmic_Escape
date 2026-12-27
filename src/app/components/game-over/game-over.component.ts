import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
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
}
