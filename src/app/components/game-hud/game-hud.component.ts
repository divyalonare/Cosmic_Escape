import { Component, input } from '@angular/core';
import { GAME_CONFIG, LEVELS } from '../../game/game-config';
import { POWERS } from '../../game/entities/power-up';
import type { FlightStats } from '../../game/engine/game-engine';

@Component({
  selector: 'app-game-hud',
  template: `
    <aside>
      <strong>{{ stats().score.toString().padStart(6, '0') }}</strong>
      {{ time() }} <b>◇ {{ stats().crystals }}</b>
      <small>{{ stats().objective || ('Level ' + stats().level) }}</small>
    </aside>
    <ul aria-label="Active powers">
      @for (effect of stats().active; track effect.kind) {
        <li [style.color]="powers[effect.kind].color">
          <svg viewBox="-12 -12 24 24" aria-hidden="true">
            <path [attr.d]="powers[effect.kind].path" />
          </svg>
          <span>{{ powers[effect.kind].name }}</span>{{ effect.seconds }}s
        </li>
      }
    </ul>
    @if (!stats().objective && stats().level > 1 && stats().seconds < (stats().level - 1) * levelSeconds + 3) {
      <p role="status">{{ levels[stats().level - 1].name }}</p>
    }
    <div role="status">
      <span>{{ lives() }} lives remaining</span>
      @for (slot of slots; track $index) {
        <svg viewBox="0 0 24 28" aria-hidden="true" [class.lost]="$index >= lives()">
          <path d="M12 2 16 14 22 22 22 26 12 21 2 26 2 22 8 14Z"/>
          <path d="M12 10V19" stroke="#101116" stroke-width="2"/>
        </svg>
      }
    </div>`,
  styles: [`
    :host { position:absolute; inset:calc(18px + env(safe-area-inset-top)) 0 auto; pointer-events:none; }
    aside { text-align:center; color:#c1cada; font:14px monospace; text-shadow:0 1px 4px #080d0e; background:radial-gradient(ellipse closest-side,#080d0ec9,transparent); }
    strong { display:block; color:#e2d4bb; font-size:22px; letter-spacing:2px; }
    b { color:#e2bd78; margin-left:6px; }
    small { display:block; margin-top:5px; font:14px Georgia,serif; color:#e2d4bb; }
    p { text-align:center; color:#e2d4bb; font:22px Georgia,serif; letter-spacing:2px;
        text-shadow:0 1px 5px #080d0e; animation:arrival 3s ease both; }
    @keyframes arrival { 0%,100% { opacity:0; } 18%,75% { opacity:1; } }
    @media(prefers-reduced-motion:reduce) { p { animation:none; } }
    div { position:absolute; top:0; right:14px; display:flex; gap:4px; }
    svg { width:20px; fill:#e2d4bb; stroke:#e2d4bb; }
    .lost { fill:none; opacity:.42; }
    ul { display:flex; gap:10px; justify-content:center; margin:6px 0; padding:0; }
    li { display:flex; align-items:center; gap:3px; font:14px monospace; background:#080d0ed9; border-radius:6px; padding:3px 6px; }
    li svg { stroke:currentColor; fill:none; stroke-width:2; stroke-linejoin:round; }
    span { position:absolute; clip-path:inset(50%); white-space:nowrap; }
  `]
})
export class GameHudComponent {
  readonly lives = input.required<number>();
  readonly levels = LEVELS;
  readonly powers = POWERS;
  readonly levelSeconds = GAME_CONFIG.levelSeconds;
  readonly stats = input.required<FlightStats>();
  readonly time = input.required<string>();
  readonly slots = Array.from({ length: GAME_CONFIG.player.lives });
}
