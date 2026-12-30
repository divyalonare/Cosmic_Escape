import { PwaService } from '../../services/pwa.service';
﻿import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonToggle } from '@ionic/angular';
import { SkyComponent } from '../../components/sky.component';
import { SettingsService } from '../../services/settings.service';
import { defaults } from '../../game/models/game-settings';

@Component({
  selector: 'app-settings',
  imports: [IonContent, IonToggle, SkyComponent, RouterLink],
  templateUrl: './settings.page.html',
  styleUrl: './settings.page.scss'
})
export class SettingsPage {
  readonly pwa=inject(PwaService);
  readonly settings = inject(SettingsService);
  readonly defaults = defaults;
  toggle(key: typeof this.switches[number][0], checked: boolean) {
    this.settings.change({ [key]: checked });
  }
  readonly switches = [
    ['voices','Character voices'], ['effects','Sound effects'], ['music','Background music'],
    ['vibration','Vibration'], ['motionEffects','Starfield and engine trails']
  ] as const;
}
