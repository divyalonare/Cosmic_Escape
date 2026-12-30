import { Injectable, isDevMode, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome:'accepted'|'dismissed'}>;
}

@Injectable({providedIn:'root'})
export class PwaService {
  readonly web=!Capacitor.isNativePlatform();
  readonly installed=signal(matchMedia('(display-mode: standalone)').matches ||
    !!(navigator as Navigator & {standalone?:boolean}).standalone);
  readonly prompt=signal<InstallEvent|null>(null);
  readonly status=signal('Preparing offline play…');
  readonly update=signal(false);
  readonly message=signal('');
  private registration?:ServiceWorkerRegistration;
  private applying=false;
  private checking=false;

  constructor(){
    if(!this.web)return;
    window.addEventListener('beforeinstallprompt',e=>{
      e.preventDefault();
      this.prompt.set(e as InstallEvent);
    });
    window.addEventListener('appinstalled',()=>{
      this.prompt.set(null);
      this.installed.set(true);
    });
    if(isDevMode()||!('serviceWorker' in navigator)){
      this.status.set('Online play only');
      return;
    }
    const sw=navigator.serviceWorker;
    sw.addEventListener('message',e=>{
      if(e.data==='READY')this.status.set('Offline ready');
      if(e.data==='INCOMPLETE')this.status.set('Offline files missing');
      if(e.data==='OTHER_TABS'){
        this.applying=false;
        this.message.set('Close other Cosmic Escape windows and try again.');
      }
    });
    sw.addEventListener('controllerchange',()=>{
      if(this.applying)location.reload();
      else sw.controller?.postMessage('VERIFY');
    });
    void this.register();
    window.addEventListener('online',()=>void this.check());
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void this.check();});
    window.setInterval(()=>{if(!document.hidden)void this.check();},3600000);
  }

  private async register(){
    try{
      const reg=this.registration=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});
      const watch=()=>{
        const worker=reg.installing;
        if(!worker)return;
        worker.addEventListener('statechange',()=>{
          if(worker.state==='installed' && reg.active){
            this.update.set(true);
            this.message.set('');
          }
          if(worker.state==='redundant'){
            if(!reg.active)this.status.set('Offline setup failed');
            else this.message.set('Update download failed. Your existing game is still available.');
          }
        });
      };
      reg.addEventListener('updatefound',watch);
      watch();
      this.update.set(!!reg.waiting && !!reg.active);
      void navigator.serviceWorker.ready.then(ready=>ready.active?.postMessage('VERIFY'));
    }catch{this.status.set('Offline setup unavailable');}
  }

  async install(){
    const event=this.prompt();
    if(!event)return;
    this.prompt.set(null);
    try{
      await event.prompt();
      await event.userChoice;
    }catch{this.message.set('Use Install app in the browser menu.');}
  }

  async check(manual=false){
    if(this.checking)return;
    if(!this.registration){if(manual)await this.register();return;}
    this.checking=true;
    try{
      if(!navigator.onLine)throw new Error();
      await this.registration.update();
      if(manual)this.message.set(this.registration.installing?'Downloading update…':'Update check complete.');
      this.registration.active?.postMessage('VERIFY');
    }catch{if(manual)this.message.set('Could not check for updates. Try again online.');}
    finally{this.checking=false;}
  }

  apply(){
    const worker=this.registration?.waiting;
    if(!worker){location.reload();return;}
    this.applying=true;
    worker.postMessage('APPLY');
  }
}
