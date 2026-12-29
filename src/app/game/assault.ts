type Point = {x:number;y:number};
interface Alien extends Point {
  hp:number; max:number; index:number; dive:number; origin:Point; aim:Point; flash:number;
}
interface Shot extends Point {vx:number;vy:number}
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
const near=(a:Point,b:Point,r:number)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
export const patterns=['Vanguard','Orbit','Grid'];

export class Assault {
  player={x:240,y:624};
  aliens:Alien[]=[];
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

  constructor(){ this.spawn(); }

  get pattern(){return this.wave%3;}
  get count(){return [7,10,15][this.pattern];}

  private spawn(){
    this.timeInWave=0;
    this.volley=2;
    this.diveAt=4;
    this.aliens=Array.from({length:this.count},(_,index)=>{
      const hp=[1,2,3][this.pattern];
      return {index,hp,max:hp,x:240,y:-40,dive:0,flash:0,origin:{x:0,y:0},aim:{x:0,y:0}};
    });
  }

  private slot(i:number):Point {
    const t=this.timeInWave;
    const x=240+Math.sin(t*1.1)*48;
    if(this.pattern===0)return {x:x+(i-3)*52,y:260-Math.abs(i-3)*42};
    if(this.pattern===1){
      const a=i*Math.PI*2/this.count+t*.68;
      return {x:x+126*Math.cos(a),y:218+116*Math.sin(a)};
    }
    return {x:x+(i%5-2)*68,y:130+Math.floor(i/5)*62+Math.sin(t*2)*16};
  }

  clearInput(){this.keys.clear();this.target=undefined;}

  update(dt:number){
    if(this.hp<=0)return;
    this.time+=dt;
    this.timeInWave+=dt;
    this.grace=Math.max(0,this.grace-dt);
    const p=this.player;
    const down=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b));
    const dx=this.target ? this.target.x-p.x : down('ArrowRight','KeyD')-down('ArrowLeft','KeyA');
    const dy=this.target ? this.target.y-p.y : down('ArrowDown','KeyS')-down('ArrowUp','KeyW');
    const length=Math.hypot(dx,dy);
    const distance=Math.min(this.target?length:Infinity,380*dt);
    if(length){
      p.x=clamp(p.x+dx/length*distance,22,458);
      p.y=clamp(p.y+dy/length*distance,48,728);
    }
    this.bank+=(Math.sign(dx)*.17-this.bank)*Math.min(1,dt*10);
    this.reload-=dt;
    if(this.reload<=0){
      this.reload+=.19;
      this.bolts.push({x:p.x,y:p.y-23,vx:0,vy:-710});
    }
    const hurt=()=>{
      if(this.grace>0)return;
      this.hp=Math.max(0,this.hp-20);
      this.grace=1.15;
    };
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
      if(near(a,p,30))hurt();
    }
    const ready=this.aliens.filter(a=>!a.dive && a.y>40);
    if(t>=this.diveAt && ready.length){
      const a=ready[Math.floor(Math.random()*ready.length)];
      a.dive=.001;a.origin={x:a.x,y:a.y};a.aim={x:p.x,y:820};
      this.diveAt=t+3.6;
    }
    if(t>=this.volley && ready.length){
      const a=ready[Math.floor(Math.random()*ready.length)];
      const angle=Math.atan2(p.y-a.y,p.x-a.x);
      for(const offset of this.pattern===2?[-.25,0,.25]:[0]){
        this.shots.push({x:a.x,y:a.y,vx:190*Math.cos(angle+offset),vy:190*Math.sin(angle+offset)});
      }
      this.volley=t+Math.max(.58,1.15-this.wave*.055);
    }
    this.shots=this.shots.filter(s=>{
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(near(s,p,17)){hurt();return false;}
      return s.y<770&&s.y>-10&&s.x>-10&&s.x<490;
    });
    this.bolts=this.bolts.filter(s=>{
      s.y+=s.vy*dt;
      const a=this.aliens.find(a=>a.y>8&&near(s,a,23));
      if(!a)return s.y>0;
      a.flash=.09;
      if(--a.hp===0){
        this.aliens.splice(this.aliens.indexOf(a),1);
        this.score+=a.max*100;
        this.kills++;
        this.sparks.push({x:a.x,y:a.y,age:0});
        if(!this.aliens.length)this.breakTime=1.3;
      }
      return false;
    });
    this.sparks=this.sparks.filter(s=>(s.age+=dt)<.4);
    if(!this.aliens.length && (this.breakTime-=dt)<=0){
      this.wave++;this.spawn();
    }
  }
}
