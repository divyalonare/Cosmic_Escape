import {position} from './chapters';
import {supplies,transmission} from './endless';
type Point = {x:number;y:number};
interface Alien extends Point {
  hp:number; max:number; index:number; dive:number; origin:Point; aim:Point; flash:number;
}
interface Shot extends Point {vx:number;vy:number}
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
const near=(a:Point,b:Point,r:number)=>(a.x-b.x)**2+(a.y-b.y)**2<r*r;

// Compact the active list in place and reuse expired projectiles across waves.
function retain<T>(items:T[],keep:(item:T)=>boolean,pool?:T[]){
  let end=0;
  for(const item of items){
    if(keep(item))items[end++]=item;
    else if(pool && pool.length<96)pool.push(item);
  }
  items.length=end;
}
export const patterns=['Vanguard','Orbit','Grid'];

const operations:Record<number,string[]> = {
  1:['Debris field','Hidden scouts','Vanguard','Veyr commander'],
  2:['Escort Horizon','Interceptors'],
  3:['Signal jammers','Veyr guard','Hive Sentinel','Recovery'],
  4:['Lunar debris','Veyr patrol'],
  5:['Archive relays','Station guard'],
  6:['Drone patrol','Drone reinforcements'],
  7:['AEGIS-09'],
  8:['Storm scouts','Heavy fighters'],
  9:['Key relays','Veyr flagship'],
  10:['First transmission','Final uplink'],
  11:['Power anchors','Helios core'],
  12:['Minefield','Orbit patrol','Heavy grid'],
  13:['Scout escort','Pursuit','Blockade'],
  14:['Gate jammers','Interceptors','Gate guards'],
  15:['Picket line','Heavy fighters','Siege carrier']
};

export class Assault {
  won=false;
  missed=false;
  cargo=0;
  transport=100;
  twin=false;
  shield=0;
  missiles=4;
  rocks:(Point & {hp:number;speed:number})[]=[];
  drops:(Point & {kind:'pod'|'crystal'|'beacon'|'gun'|'shield'|'file'|'repair'|'rapid'})[]=[];
  private dropDelay=2;
  private broken=0;
  private rockDelay=0;
  damaged=false;

  tilt={x:0,y:0};
  rapid=0;
  twinTime=0;
  private supplyIndex=0;
  private pickupTime=0;
  private pickup='';
  get level(){return this.wave+1;}
  get saved(){return Math.floor(this.wave/5);}
  get carrier(){return !this.id && this.level%5===0;}
  get difficulty(){return ['Patrol','Danger','Severe','Extreme'][Math.min(3,Math.floor(this.wave/5))];}
  get radio(){
    if(this.pickupTime>0)return this.pickup;
    if(this.carrier && !this.aliens.length)return 'Lyra · Gate clear! Convoy '+(this.saved+1)+' made it through.';
    return transmission(this.wave);
  }
  get buffs(){
    return [[this.twinTime,'Twin'],[this.rapid,'Rapid'],[this.shield,'Shield']]
      .filter(([n])=>Number(n)>0).map(([n,label])=>label+' '+Math.ceil(Number(n))+'s').join(' · ');
  }
  private supply(a:Point){
    const kind=supplies[this.supplyIndex++%supplies.length];
    this.drops.push({x:clamp(a.x,35,445),y:Math.min(a.y,380),kind});
  }

  cooldown=0;
  pulseTime=0;
  get lunar(){return this.id>=4 && this.id<=7;}
  get pulseEnabled(){return this.id>=6;}
  get defending(){return this.rescue || this.id===10 || this.id===13;}
  get core(){return this.id===7 || (this.id===11 && this.wave===1);}
  get sealed(){return this.core && !this.pulseTime;}
  get rockGoal(){return this.id===12?12: this.id===4?8:this.id===1?10:0;}
  get debris(){return this.wave===0 && this.broken<this.rockGoal;}

  pulse(){
    if(!this.pulseEnabled || this.cooldown || this.hp<=0 || this.won)return;
    this.shots=[];
    this.cooldown=8;
    this.pulseTime=5;
    this.shield=1;
  }

  get stage(){return this.carrier?'Veyr carrier':operations[this.id]?.[this.wave] ?? patterns[this.pattern];}
  get boss(){return (this.id===15 && this.wave===2) ||  this.carrier || this.core || (this.id===9 && this.wave===1) || this.id===1 && this.wave===3 || this.id===3 && this.wave===2;}
  get jammer(){return [3,5,9,11,14].includes(this.id) && this.wave===0;}
  get rescue(){return this.id===2;}
  get objective(){
    if(this.rockGoal && !this.wave)return 'Break rocks · '+this.broken+'/'+this.rockGoal;
    if(this.id===5)return 'Files '+this.cargo+'/5 · '+(this.jammer?'Relays ':'Guards ')+this.aliens.length;
    if(this.id===6)return 'Drones destroyed · '+this.kills+'/15';
    if(this.id===9 && this.jammer)return 'Relays left '+this.aliens.length+' · Key '+this.cargo+'/3';
    if(this.id===9 && !this.aliens.length)return 'Catch gold · '+this.cargo+'/3';
    if(this.id===13)return 'Scout '+this.transport+'% · '+this.aliens.length+' left';
    if(this.id===10)return 'Transmitter '+this.transport+'% · '+this.aliens.length+' left';
    if(this.id===11 && this.jammer)return 'Anchors left · '+this.aliens.length;
    if(this.id===11 && !this.aliens.length)return 'Helios offline';
    if(this.id===7 && !this.aliens.length)return 'Guardian defeated';
    if(this.core)return (this.sealed?'Shield up · Pulse [E]':'Core open '+Math.ceil(this.pulseTime)+'s')+' · '+(this.aliens[0]?.hp??0)+' HP';
    if(this.rescue)return 'Pods '+this.cargo+'/3  ·  Convoy '+this.transport+'%';
    if(this.id===3 && this.wave===3)return this.cargo<4?'Catch gold · '+this.cargo+'/4':'Catch the violet beacon';
    if(this.boss)return this.stage+' · '+(this.aliens[0]?.hp??0)+' HP';
    if(this.id===14 && this.jammer)return 'Gate jammers · '+this.aliens.length+' left';
    if(this.jammer)return 'Jammers '+(4-this.aliens.length)+'/4 · Gold '+this.cargo+'/4';
    return this.stage+' · '+this.aliens.length+' left';
  }

  missile(){
    if(!this.rescue || !this.missiles || !this.aliens.length || this.hp<=0)return;
    this.missiles--;
    this.destroy(this.aliens[0]);
  }

  private destroy(a:Alien){
    this.aliens.splice(this.aliens.indexOf(a),1);
    this.score+=a.max*100;
    this.kills++;
    if(!this.id && (this.carrier || (this.count-this.aliens.length)%5===2))this.supply(a);
    this.sparks.push({x:a.x,y:a.y,age:0});
    if(this.jammer && this.id!==11 && this.id!==14)this.drops.push({x:a.x,y:a.y,kind:this.id===5?'file':'crystal'});
    if(!this.aliens.length)this.breakTime=1.3;
  }

  private objectives(dt:number,hurt:()=>void){
    if(this.debris){
      this.rockDelay-=dt;
      if(this.rockDelay<=0 && this.rocks.length+this.broken<this.rockGoal){
        this.rockDelay=.78;
        this.rocks.push({x:40+Math.random()*400,y:-25,hp:2,speed:95+Math.random()*38});
      }
      this.rocks=this.rocks.filter(r=>{
        r.y+=dt*r.speed;
        if(near(r,this.player,35)){hurt();return false;}
        return r.y<790;
      });
    }
    if(this.id===9 && !this.jammer && this.cargo<3 && !this.drops.length){
      this.drops.push({x:60+Math.random()*360,y:55,kind:'crystal'});
    }
    if(this.id===5 && !this.jammer && this.cargo<5 && !this.drops.length){
      this.drops.push({x:60+Math.random()*360,y:55,kind:'file'});
    }
    this.dropDelay-=dt;
    if(this.dropDelay<=0 && this.rescue && this.cargo<3 && !this.drops.some(d=>d.kind==='pod')){
      this.drops.push({x:60+Math.random()*360,y:55,kind:'pod'});
      this.dropDelay=4;
    }
    if(this.id===3 && this.wave===3 && !this.drops.length){
      this.drops.push({x:60+Math.random()*360,y:54,kind:this.cargo<4?'crystal':'beacon'});
    }
    this.drops=this.drops.filter(d=>{
      d.y+=dt*116;
      if(near(d,this.player,38)){
        if(!this.id){
          if(d.kind==='gun'){this.twin=true;this.twinTime=12;this.pickup='Twin lasers · 12 seconds';}
          if(d.kind==='shield'){this.shield=8;this.pickup='Shield · 8 seconds';}
          if(d.kind==='rapid'){this.rapid=10;this.pickup='Rapid fire · 10 seconds';}
          if(d.kind==='repair'){
            const gain=Math.min(30,100-this.hp);
            this.hp+=gain;this.pickup=gain?'Hull repaired · +'+gain+'%':'Hull already full · +50 points';
          }
          this.pickupTime=1.6;
        }
        else if(d.kind==='gun')this.twin=true;
        else if(d.kind==='shield')this.shield=8;
        else if(d.kind==='beacon')this.won=true;
        else this.cargo++;
        this.score+=50;
        return false;
      }
      if(d.y<780)return true;
      if(d.kind==='pod')this.missed=true;
      return false;
    });
  }

  player={x:240,y:624};
  aliens:Alien[]=[];
  private spare:Shot[]=[];
  private fire(list:Shot[],x:number,y:number,vx:number,vy:number){
    const shot=this.spare.pop()??{x,y,vx,vy};
    shot.x=x;shot.y=y;shot.vx=vx;shot.vy=vy;
    list.push(shot);
  }
  shots:Shot[]=[];
  bolts:Shot[]=[];
  sparks:(Point & {age:number})[]=[];
  hp=100;
  score=0;
  kills=0;
  wave=0;
  time=0;
  grace=0;
  bank=0;
  target?:Point;
  keys=new Set<string>();
  private timeInWave=0;
  private reload=0;
  private volley=2;
  private diveAt=4;
  private breakTime=0;

  readonly pressure:number;
  constructor(readonly id=0){
    this.pressure=Math.max(0,position(id)-7);
    this.twin=id>=8;this.spawn();
  }

  get pattern(){return this.id===6 || this.id===8 || this.id===15?(this.wave+1)%3: this.id===1 ? (this.wave===1?1:0) : this.wave%3;}
  get count(){
    if(this.carrier)return 1;
    if(this.id===1)return [0,6,7,1][this.wave];
    if(this.id===3)return [4,10,1,0][this.wave];
    if(this.id===4)return this.wave?10:0;
    if(this.id===5)return this.wave?10:5;
    if(this.id===6)return this.wave?8:7;
    if(this.id===12 && this.wave===0)return 0;
    if(this.id===14 && this.wave===0)return 5;
    if(this.id===15 && this.wave===2)return 1;
    if(this.id===7)return 1;
    if(this.id===9)return this.wave?1:3;
    if(this.id===11)return this.wave?1:4;
    return [7,10,15][this.pattern];}

  private spawn(){
    this.timeInWave=0;
    this.volley=2;
    this.diveAt=4;
    this.aliens=Array.from({length:this.count},(_,index)=>{
      const hp=this.carrier?36+Math.floor(this.wave/5)*10:this.boss ? (this.id===1?24:this.id===7?72:this.id===11?156:this.id===15?112:this.id===9?96:60) : this.jammer?5+this.pressure:this.id===1?1:[1,2,3][this.pattern]+(this.id?Math.ceil(this.pressure/3):Math.min(5,Math.floor(this.wave/5)));
      return {index,hp,max:hp,x:240,y:-40,dive:0,flash:0,origin:{x:0,y:0},aim:{x:0,y:0}};
    });
  }

  private slot(i:number):Point {
    const t=this.timeInWave;
    const x=240+Math.sin(t*1.1)*48;
    if(this.boss)return {x:240+Math.sin(t*.8)*115,y:165+Math.cos(t)*30};
    if(this.jammer)return {x:240+(i-(this.count-1)/2)*(this.count===5?90:100),y:145+65*(i%2)};
    if(this.pattern===0)return {x:x+(i-3)*52,y:260-Math.abs(i-3)*42};
    if(this.pattern===1){
      const a=i*Math.PI*2/this.count+t*.68;
      return {x:x+126*Math.cos(a),y:218+116*Math.sin(a)};
    }
    return {x:x+(i%5-2)*68,y:130+Math.floor(i/5)*62+Math.sin(t*2)*16};
  }

  clearInput(){this.tilt={x:0,y:0};this.keys.clear();this.target=undefined;}

  update(dt:number){
    if(this.hp<=0 || this.won || !this.transport)return;
    if(!this.id){
      this.twinTime=Math.max(0,this.twinTime-dt);
      this.twin=this.twinTime>0;
      this.rapid=Math.max(0,this.rapid-dt);
      this.pickupTime=Math.max(0,this.pickupTime-dt);
    }
    this.cooldown=Math.max(0,this.cooldown-dt);
    this.pulseTime=Math.max(0,this.pulseTime-dt);
    this.shield=Math.max(0,this.shield-dt);
    this.time+=dt;
    this.timeInWave+=dt;
    this.grace=Math.max(0,this.grace-dt);
    const p=this.player;
    const down=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b));
    const dx=this.target ? this.target.x-p.x : !this.keys.size?this.tilt.x:down('ArrowRight','KeyD')-down('ArrowLeft','KeyA');
    const dy=this.target ? this.target.y-p.y : !this.keys.size?this.tilt.y:down('ArrowDown','KeyS')-down('ArrowUp','KeyW');
    const length=Math.hypot(dx,dy);
    const distance=Math.min(this.target?length:380*dt*length,380*dt);
    if(length){
      p.x=clamp(p.x+dx/length*distance,22,458);
      p.y=clamp(p.y+dy/length*distance,48,728);
    }
    this.bank+=(Math.sign(dx)*.17-this.bank)*Math.min(1,dt*10);
    this.reload-=dt;
    if(this.reload<=0){
      this.reload+=this.rapid>0?.095:.19;
      for(const offset of this.twin?[-10,10]:[0])this.fire(this.bolts,p.x+offset,p.y-23,0,-710);
    }
    const hurt=()=>{
      if(this.grace>0||this.shield)return;
      this.damaged=true;
      this.hp=Math.max(0,this.hp-20);
      this.grace=1.15;
    };
    this.objectives(dt,hurt);
    const t=this.timeInWave;
    for(const a of this.aliens){
      a.flash=Math.max(0,a.flash-dt);
      const slot=this.slot(a.index);
      const u=clamp((t-a.index*.055)/1.15,0,1);
      a.x=slot.x;
      a.y=-40+(slot.y+40)*(1-(1-u)**3);
      if(a.dive<0){ a.dive=Math.min(0,a.dive+dt); a.y+=(a.y+35)*a.dive; } else if(a.dive){
        a.dive+=dt;
        const v=Math.min(1,a.dive/1.45);
        a.x=a.origin.x+(a.aim.x-a.origin.x)*v+Math.sin(v*Math.PI)*42;
        a.y=a.origin.y+(a.aim.y-a.origin.y)*v;
        if(v===1) a.dive=-1;
      }
      if(near(a,p,this.boss?62:30))hurt();
    }
    const ready=t>=this.volley || (!this.boss && !this.jammer && t>=this.diveAt) ? this.aliens.filter(a=>!a.dive && a.y>40):[];
    if(!this.boss && !this.jammer && t>=this.diveAt && ready.length){
      const a=ready[Math.floor(Math.random()*ready.length)];
      a.dive=.001;a.origin={x:a.x,y:a.y};a.aim={x:p.x,y:820};
      this.diveAt=t+(this.id?3.6-this.pressure*.18:Math.max(1.6,3.6-this.wave*.12));
    }
    if(t>=this.volley && ready.length){
      const a=ready[Math.floor(Math.random()*ready.length)];
      const escort=this.defending && Math.floor(t/2)%2===1;
      const angle=escort?Math.atan2(700-a.y,240-a.x):Math.atan2(p.y-a.y,p.x-a.x);
      const speed=this.id?190+this.pressure*12:Math.min(340,190+this.wave*8);
      for(const offset of this.boss ? (a.hp<a.max/2?[-.56,-.28,0,.28,.56]:[-.3,0,.3]) : this.pattern===2?[-.25,0,.25]:[0]){
        this.fire(this.shots,a.x,a.y,speed*Math.cos(angle+offset),speed*Math.sin(angle+offset));
      }
      this.volley=t+(this.id>=8?.82-this.pressure*.09:this.id?1.45:0)+Math.max(.58,1.15-this.wave*.055);
    }
    retain(this.shots,s=>{
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(this.defending && near(s,{x:240,y:700},28)){
        this.transport=Math.max(0,this.transport-(this.id===10?18:this.id===13?13:10));
        return false;
      }
      if(near(s,p,17)){hurt();return false;}
      return s.y<770&&s.y>-10&&s.x>-10&&s.x<490;
    },this.spare);
    retain(this.bolts,s=>{
      s.y+=s.vy*dt;
      const rock=this.rocks.find(r=>r.hp>0&&near(s,r,27));
      if(rock){
        if(--rock.hp===0){
          this.rocks.splice(this.rocks.indexOf(rock),1);
          this.sparks.push({x:rock.x,y:rock.y,age:0});
          this.broken++;this.score+=50;
          if((this.id===1 && this.broken===3)||this.broken===8)this.drops.push({x:rock.x,y:rock.y,kind:this.broken===3?'gun':'shield'});
          if(this.broken===this.rockGoal)this.breakTime=1;
        }
        return false;
      }
      if(this.defending){
        const threat=this.shots.find(h=>near(s,h,16));
        if(threat){this.shots.splice(this.shots.indexOf(threat),1);return false;}
      }
      const a=this.aliens.find(a=>a.y>8&&near(s,a,this.core && !this.sealed?31:this.boss?55:23));
      if(!a)return s.y>0;
      if(this.sealed)return false;
      a.flash=.09;
      if(--a.hp===0)this.destroy(a);
      else if(this.carrier && a.hp===Math.floor(a.max/2))this.supply(a);
      return false;
    },this.spare);
    retain(this.sparks,s=>(s.age+=dt)<.4);
    if(!this.hp || !this.transport){this.won=false;return;}
    if(this.debris)return;
    if(this.id===3 && this.wave===3)return;
    if(!this.aliens.length && (this.breakTime-=dt)<=0){
      if(this.id && this.wave===operations[this.id].length-1){
        this.won=this.id===9?this.cargo>=3:this.id===5?this.cargo>=5:!this.rescue || this.cargo>=3;
        return;
      }
      this.shots=[];
      if(this.id)this.hp=Math.min(100,this.hp+20-Math.min(12,this.pressure*2));
      this.wave++;this.spawn();
    }
  }
}
