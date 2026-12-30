import {ChangeDetectorRef,Component, ElementRef, HostListener, ViewChild, inject, signal, OnDestroy} from '@angular/core';
import {CampaignService} from './campaign/campaign.service';
import {missions,chapterFinished} from './game/chapters';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {IonContent} from '@ionic/angular';
import {Capacitor,PluginListenerHandle} from '@capacitor/core';
import {Motion} from '@capacitor/motion';
import {flightTilt} from './game/endless';
import {App} from '@capacitor/app';
import {display,FrameClock} from './game/display';
import {Assault} from './game/assault';
import {drawSky} from './flight-sky';
import {paint} from './assault-art';
import {AudioService} from './services/audio.service';
import {HapticsService} from './services/haptics.service';
import {SettingsService} from './services/settings.service';

@Component({
 selector:'app-assault', imports:[IonContent,RouterLink],
 templateUrl:'./assault.html',styleUrls:['./assault.scss','./assault-overlay.scss']
})
export class AssaultPage implements OnDestroy {
 @ViewChild('sky') sky!:ElementRef<HTMLCanvasElement>;
 @HostListener('window:resize')
 redrawSky(){
   if(!this.active)return;
   const canvas=this.field.nativeElement;
   const mode=this.settings.value().graphics;
   const {scale,fps}=display(mode,canvas.clientWidth,devicePixelRatio,480);
   this.clock.reset(fps);
   canvas.width=480*scale;canvas.height=760*scale;
   drawSky(this.sky.nativeElement,this.id,scale);
   this.paint();
 }
 private clock=new FrameClock();
 private lastHud=0;
 private reduced=matchMedia('(prefers-reduced-motion: reduce)');
 private appListener?:Promise<PluginListenerHandle>;
 @ViewChild('field') field!:ElementRef<HTMLCanvasElement>;
 private change=inject(ChangeDetectorRef);
 private audio=inject(AudioService);
 private settings=inject(SettingsService);
 private active=false;
 private frame=0;
 private last=0;
 private drag?:number;
 private touch?:{x:number;y:number};
 private listener?:PluginListenerHandle;
 private session=0;
 readonly supportsFullscreen=!!document.fullscreenEnabled;
 private haptics=inject(HapticsService);
 get steering(){return this.settings.steering;}
 readonly tiltStatus=signal('');
 private async enableTilt(){
   const token=++this.session;
   await this.settings.ready;
   const options=this.settings.value();
   if(token!==this.session || !this.settings.steering)return;
   this.tiltStatus.set('Hold steady to centre');
   let neutral:{x:number;y:number;angle:number}|undefined;
   const handle=await Motion.addListener('orientation',({gamma,beta})=>{
     if(token!==this.session || !Number.isFinite(gamma) || !Number.isFinite(beta))return;
     const angle=((screen.orientation?.angle??window.orientation??0)+360)%360;
     if(!neutral || neutral.angle!==angle){
       neutral={x:gamma,y:beta,angle};
       this.tiltStatus.set('Tilt + drag');
     }
     const pitch=(beta-neutral.y+540)%360-180;
     const aim=flightTilt(gamma-neutral.x,pitch,angle,options.sensitivity);
     for(const axis of ['x','y'] as const){
       const old=this.game.tilt[axis];
       this.game.tilt[axis]=aim[axis]===0?0:old+(aim[axis]-old)*.45;
     }
   });
   if(token!==this.session){await handle.remove();return;}
   this.listener=handle;
   window.setTimeout(()=>{
     if(token===this.session && !neutral)this.tiltStatus.set('Drag to steer');
   },1800);
 }
 readonly id=Number(inject(ActivatedRoute).snapshot.data['mission']??0);
 readonly chapterEnd=chapterFinished(this.id);
 readonly spec=missions[this.id-1];
 readonly campaign=inject(CampaignService);
 awards:string[]=[];
 game=new Assault(this.id);
 get title(){return this.spec?.name ?? 'Endless';}
 get briefing(){return this.spec?.goal ?? 'While Nova races to shut down Helios, you fly the rear guard. Lyra has a hospital ship waiting at the gate. Break through five levels to get it home. Then answer the next distress call.';}
 missile(){
   if(this.state()==='running'){this.game.missile();this.change.markForCheck();}
 }

 state=signal<'ready'|'running'|'paused'|'over'|'won'>('ready');
 full=signal(false);
 error=signal('');
 ionViewDidEnter(){
   this.active=true;
   if(Capacitor.isNativePlatform())this.appListener=App.addListener('appStateChange',state=>{
     if(!state.isActive)this.pause();
   });
   void this.settings.ready.then(()=>this.redrawSky());
   this.game=new Assault(this.id);
   this.state.set('ready');
   this.paint();
   if(this.id)this.start();
 }
 ionViewWillLeave(){
   if(!this.active)return;
   this.active=false;
   void this.appListener?.then(handle=>handle.remove());
   this.appListener=undefined;
   this.pause();
   // Release pixel buffers while Ionic retains the inactive page.
   for(const {nativeElement} of [this.field,this.sky])nativeElement.width=nativeElement.height=1;
   if(document.fullscreenElement)void document.exitFullscreen();
 }
 ngOnDestroy(){this.ionViewWillLeave();}
 private paint(){
   const ctx=this.field.nativeElement.getContext('2d')!;
   paint(ctx,this.game,this.settings.value().motionEffects && !this.reduced.matches);
 }
 start(){
   if(this.state()==='running')return;
   const resume=this.state()==='paused';
   if(!resume)this.game=new Assault(this.id);
   this.state.set('running');
   void this.enableTilt().catch(()=>this.tiltStatus.set('Drag to steer'));
   this.audio.start(!resume);
   this.last=performance.now();
   this.frame=requestAnimationFrame(this.tick);
 }
 private tick=(now:number)=>{
   if(!this.active||this.state()!=='running')return;
   if(!this.clock.due(now)){this.frame=requestAnimationFrame(this.tick);return;}
   const g=this.game, hp=g.hp, kills=g.kills, score=g.score,wave=g.wave;
   let dt=Math.max(0,Math.min(.06,(now-this.last)/1000));
   this.last=now;
   while(dt>0){const step=Math.min(dt,1/90);g.update(step);dt-=step;}
   if(hp!==g.hp || score!==g.score || wave!==g.wave || now-this.lastHud>=100){
     this.lastHud=now;
     this.change.markForCheck();
   }
   if(this.settings.native && this.settings.value().vibration){
     if(g.won)void this.haptics.play('record');
     else if(hp>g.hp)void this.haptics.play('damage');
   }
   if(hp>g.hp)this.audio.cue('damage');
   else if(kills!==g.kills || score!==g.score)this.audio.cue('crystal');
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
   this.game.clearInput();this.drag=undefined;this.touch=undefined;
   ++this.session;
   void this.listener?.remove();
   this.listener=undefined;
   this.tiltStatus.set('');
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
     if(e.pointerType==='touch')this.touch={x:e.clientX,y:e.clientY};
   }
   if(this.drag!==e.pointerId)return;
   const b=canvas.getBoundingClientRect();
   if(this.touch){
     const origin=this.game.target??this.game.player;
     this.game.target={
       x:Math.max(22,Math.min(458,origin.x+(e.clientX-this.touch.x)*480/b.width)),
       y:Math.max(48,Math.min(728,origin.y+(e.clientY-this.touch.y)*760/b.height))
     };
     this.touch={x:e.clientX,y:e.clientY};
     return;
   }
   this.game.target={x:(e.clientX-b.left)*480/b.width,y:(e.clientY-b.top)*760/b.height};
 }
 release(e:PointerEvent){
   if(this.drag===e.pointerId){this.drag=undefined;this.touch=undefined;this.game.target=undefined;}
 }
}
