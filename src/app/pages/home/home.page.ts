import { StorageService } from '../../services/storage.service';
import { SkyComponent } from '../../components/sky.component';
import { Component } from '@angular/core';
import { IonButton, IonContent } from '@ionic/angular';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [SkyComponent, IonContent, IonButton, RouterLink],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss'
})
export class HomePage {
  constructor(readonly storage: StorageService) {}
}
