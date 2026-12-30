import { PwaService } from './services/pwa.service';
import { AudioService } from './services/audio.service';
import { Component, HostListener, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

@Component({
  selector: 'app-root',
  imports: [IonApp, IonRouterOutlet],
  template: '<ion-app><ion-router-outlet /></ion-app>'
})
export class AppComponent {
  private pwa=inject(PwaService);
  private audio = inject(AudioService);
  @HostListener('document:click')
  @HostListener('document:keydown')
  unlockAudio() { this.audio.unlock(); }
}
