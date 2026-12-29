import {ChangeDetectorRef,Component, ElementRef, HostListener, ViewChild, inject, signal, OnDestroy} from '@angular/core';
import {CampaignService} from './campaign/campaign.service';
import {missions,chapterFinished} from './game/chapters';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {IonContent} from '@ionic/angular';
import {Assault,patterns} from './game/assault';
import {drawSky} from './flight-sky';
import {paint} from './assault-art';
import {AudioService} from './services/audio.service';
import {SettingsService} from './services/settings.service';

@Component({
 selector:'app-assault', imports:[IonContent,RouterLink],
 templateUrl:'./assault.html',styleUrls:['./assault.scss','./assault-overlay.scss']
})
export class AssaultPage implements OnDestroy {
 @ViewChild('sky') sky!:ElementRef<HTMLCanvasElement>;
 @HostListener('window:resize')
 redrawSky(){if(this.active)drawSky(this.sky.nativeElement,this.id);}
 @ViewChild('field') field!:ElementRef<HTMLCanvasElement>;
 private change=inject(ChangeDetectorRef);
 private audio=inject(AudioService);
 private settings=inject(SettingsService);
 private active=false;
 private frame=0;
 private last=0;
 private drag?:number;
 readonly id=Number(inject(ActivatedRoute).snapshot.data['mission']??0);
 readonly chapterEnd=chapterFinished(this.id);
 readonly spec=missions[this.id-1];
 readonly campaign=inject(CampaignService);
 awards:string[]=[];
 game=new Assault(this.id);
 get title(){return this.spec?.name ?? 'Endless';}
 get briefing(){return this.spec?.goal ?? 'Operation Last Stand. Earth’s evacuation fleet needs time. Hold the perimeter against wave after wave of Veyr fighters.';}
 missile(){
   if(this.state()==='running'){this.game.missile();this.change.markForCheck();}
 }
 patterns=patterns;
 state=signal<'ready'|'running'|'paused'|'over'|'won'>('ready');
 full=signal(false);
 error=signal('');
 ionViewDidEnter(){
   this.active=true;this.redrawSky();
   this.game=new Assault(this.id);
   this.state.set('ready');
   this.paint();
   if(this.id)this.start();
 }
 ionViewWillLeave(){
   if(!this.active)return;
   this.active=false;
   this.pause();
   if(document.fullscreenElement)void document.exitFullscreen();
 }
 ngOnDestroy(){this.ionViewWillLeave();}
 private paint(){
   const ctx=this.field.nativeElement.getContext('2d')!;
   paint(ctx,this.game,this.settings.value().motionEffects && !matchMedia('(prefers-reduced-motion: reduce)').matches);
 }
 start(){
   if(this.state()==='running')return;
   const resume=this.state()==='paused';
   if(!resume)this.game=new Assault(this.id);
   this.state.set('running');
   this.audio.start(!resume);
   this.last=performance.now();
   this.frame=requestAnimationFrame(this.tick);
 }
 private tick=(now:number)=>{
   if(!this.active||this.state()!=='running')return;
   const g=this.game, hp=g.hp, kills=g.kills, wave=g.wave;
   let dt=Math.max(0,Math.min(.06,(now-this.last)/1000));
   this.last=now;
   while(dt>0){const step=Math.min(dt,1/90);g.update(step);dt-=step;}
   if(this.id||hp!==g.hp||kills!==g.kills||wave!==g.wave)this.change.markForCheck();
   if(hp!==g.hp)this.audio.cue('damage');
   else if(kills!==g.kills)this.audio.cue('crystal');
   this.paint();
   if(g.won){
     this.pause();
     this.awards=this.campaign.award({id:this.id,damaged:g.damaged,missed:g.missed,won:true,combat:this.id===6 || this.id===8?{kills:g.kills}:undefined});
     this.state.set('won');this.audio.cue('record');return;
   }
   if(!g.hp||!g.transport){this.pause();this.state.set('over');this.audio.cue('end');return;}
   this.frame=requestAnimationFrame(this.tick);
 };
 @HostListener('window:blur')
 pause(){
   if(this.state()!=='running')return;
   cancelAnimationFrame(this.frame);
   this.game.clearInput();this.drag=undefined;
   this.state.set('paused');this.audio.pause();
 }
 @HostListener('document:visibilitychange')
 hidden(){if(document.hidden)this.pause();}
 @HostListener('document:fullscreenchange')
 changed(){this.full.set(!!document.fullscreenElement);}
 async fullscreen(){
   this.error.set('');
   try{
     if(document.fullscreenElement)await document.exitFullscreen();
     else await document.documentElement.requestFullscreen();
   }catch{this.error.set('Fullscreen unavailable');}
 }
 @HostListener('window:keyup',['$event'])
 @HostListener('window:keydown',['$event'])
 key(e:KeyboardEvent){
   if(!this.active)return;
   if(e.type==='keyup'){this.game.keys.delete(e.code);return;}
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(this.game.pulseEnabled && e.code==='KeyE' && this.state()==='running'){
     e.preventDefault();if(!e.repeat)this.game.pulse();return;
   }
   if(this.id===2&&e.code==='Space'&&this.state()==='running'){
     e.preventDefault();if(!e.repeat)this.missile();return;
   }
   if(e.code==='KeyF'&&!e.repeat)void this.fullscreen();
   if(e.code==='Escape'&&!e.repeat){
     if(this.state()==='paused')this.start();else this.pause();
   }
   if(this.state()==='running'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
     e.preventDefault();this.game.keys.add(e.code);this.game.target=undefined;
   }
 }
 steer(e:PointerEvent){
   if(this.state()!=='running'||!e.isPrimary)return;
   const canvas=this.field.nativeElement;
   if(e.type==='pointerdown'&&e.button===0){
     canvas.setPointerCapture(e.pointerId);this.drag=e.pointerId;
   }
   if(this.drag!==e.pointerId)return;
   const b=canvas.getBoundingClientRect();
   this.game.target={x:(e.clientX-b.left)*480/b.width,y:(e.clientY-b.top)*760/b.height};
 }
 release(e:PointerEvent){
   if(this.drag===e.pointerId){this.drag=undefined;this.game.target=undefined;}
 }
}
