import { Routes } from '@angular/router';

import { missions } from './game/chapters';
import { unlocked } from './campaign/campaign.service';
export const routes: Routes = [
  { path:'last-stand',data:{endless:true},loadComponent:()=>import('./campaign/campaign.page').then(m=>m.CampaignPage) },
  { path: 'assault', loadComponent: () => import('./assault').then(m => m.AssaultPage) },
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', loadComponent: () => import('./pages/home/home.page').then(m => m.HomePage) },
  { path: 'campaign', loadComponent: () => import('./campaign/campaign.page').then(m => m.CampaignPage) },
  ...missions.map(({id}) => ({
    path: 'flight/' + id, data: {mission:id}, canActivate: [() => unlocked(id)],
    loadComponent: () => import('./assault').then(m => m.AssaultPage)
  })),
  { path: 'game', loadComponent: () => import('./pages/game/game.page').then(m => m.GamePage) },
  { path: 'settings', loadComponent: () => import('./pages/settings/settings.page').then(m => m.SettingsPage) },
  { path: 'how-to-play', loadComponent: () => import('./pages/how-to-play/how-to-play.page').then(m => m.HowToPlayPage) }
];
