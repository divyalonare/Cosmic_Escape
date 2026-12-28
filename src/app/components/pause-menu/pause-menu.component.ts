import { Component, output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-pause-menu',
  imports: [RouterLink],
  template: `
    <section>
      <h1>Flight paused</h1>
      <button (click)="resume.emit()">Resume</button>
      <button (click)="restart.emit()">Restart flight</button>
      <a routerLink="/home">Main menu</a>
    </section>`,
  styles: [`
    :host { position:absolute; inset:0; display:flex; overflow:auto; background:#080d0edb; }
    section { display:grid; width:min(78vw,280px); margin:auto; padding:24px 0; text-align:center; gap:14px; }
    h1 { font:36px Georgia,serif; margin:0 0 18px; }
    button,a { color:#e2d4bb; padding:14px; border-radius:7px; font:17px Georgia,serif; }
    button { background:#24394c; }
    button:first-of-type { background:#c9b188; color:#101116; font-weight:bold; }
  `]
})
export class PauseMenuComponent {
  readonly resume = output<void>();
  readonly restart = output<void>();
}
