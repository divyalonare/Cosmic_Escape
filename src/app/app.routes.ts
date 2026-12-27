import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', loadComponent: () => import('./pages/home/home.page').then(m => m.HomePage) },
  { path: 'game', loadComponent: () => import('./pages/game/game.page').then(m => m.GamePage) },
  { path: 'settings', loadComponent: () => import('./pages/settings/settings.page').then(m => m.SettingsPage) },
  { path: 'how-to-play', loadComponent: () => import('./pages/how-to-play/how-to-play.page').then(m => m.HowToPlayPage) }
];
