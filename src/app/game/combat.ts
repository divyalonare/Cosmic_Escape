import type { Player } from './entities/player';

const fleet = [
  {name:'Scout', hp:10, speed:108, radius:16},
  {name:'Hunter', hp:30, speed:74, radius:18},
  {name:'Sentinel', hp:40, speed:57, radius:21},
  {name:'Heavy', hp:60, speed:45, radius:26}
];
type Point = {x:number; y:number};
type Drone = Point & {type:typeof fleet[number]; hp:number; reload:number};
type Bolt = Point & {dx:number; dy:number};
const clamp = (x:number) => Math.max(28,Math.min(332,x));
const near = (a:Point,b:Point,r:number) => Math.hypot(a.x-b.x,a.y-b.y)<=r;

export class Combat {
  drones:Drone[] = [];
  lasers:Point[] = [];
  shots:Bolt[] = [];
  explosions:(Point & {age:number})[] = [];
  kills = 0;
  collapse = 0;
  hp = 1600;
  x = 180;
  time = 0;
  stun = 0;
  beam = 0;
  lane = 0;
  private spawn = .5;
  private count = 0;
  private fire = 0;
  private cannon = 2;
  private sweep = 3;
  constructor(readonly boss:boolean) {}

  get phase() { return this.hp > 1120 ? 1 : this.hp > 640 ? 2 : this.hp > 160 ? 3 : 4; }
  get victory() { return this.boss ? this.collapse >= 1.2 : this.kills >= 15; }
  get progress() { return this.boss ? this.hp : this.kills; }
  get beamX() { return this.lane + Math.max(0, this.beam-1.5)*70*(this.lane<180 ? 1 : -1); }

  emp() {
    this.stun = 4;
    this.shots = [];
    this.beam = 0;
    this.sweep = 3;
  }

  private burst(x:number,y:number) { this.explosions.push({x,y,age:0}); }

  update(dt:number,p:Player,shield:boolean) {
    if (this.boss && !this.hp) {
      this.collapse += dt;
      return;
    }
    const hit = () => { if (!shield) p.takeHit(); };
    this.stun = Math.max(0,this.stun-dt);
    const step = this.stun ? 0 : dt;
    this.time += step;
    this.fire -= dt;
    if (this.fire <= 0) {
      this.fire += .35;
      this.lasers.push({x:p.x,y:p.y-26});
    }
    if (this.boss) {
      this.x = 180 + 88*Math.sin(this.time*.48);
      this.cannon -= step;
      if (this.cannon <= 0) {
        this.cannon = this.phase === 4 ? 1.6 : 2.6;
        this.shots.push({x:this.x,y:210,dx:(p.x-this.x)*.45,dy:158});
      }
      if (this.phase >= 3 && !this.stun) {
        this.sweep -= step;
        if (this.sweep<=0) { this.lane=p.x; this.beam=.01; this.sweep=8; }
        if (this.beam) {
          this.beam += step;
          if (this.beam>3) this.beam=0;
          else if (this.beam>1.5 && Math.abs(p.x-this.beamX)<20) hit();
        }
      }
    }
    if (!this.boss || this.phase===2) {
      this.spawn -= step;
      if (this.spawn<=0 && !this.stun) {
        this.spawn = this.boss ? 6 : 2.15;
        const type=fleet[this.count++ % (this.boss ? 2 : 4)];
        this.drones.push({type,hp:type.hp,x:35+Math.random()*290,y:this.boss?210:0,reload:3});
      }
    }
    this.drones=this.drones.filter(d=>{
      d.y+=step*d.type.speed;
      if (d.type.name==='Hunter') d.x=clamp(d.x+Math.sign(p.x-d.x)*step*32);
      d.reload-=step;
      if (d.type.name==='Sentinel' && d.reload<=0 && d.y<425) {
        this.shots.push({x:d.x,y:d.y,dx:0,dy:170});
        d.reload=2.5;
      }
      if (near(d,p,d.type.radius+12)) { hit(); this.burst(d.x,d.y); return false; }
      return d.y<680;
    });
    this.shots=this.shots.filter(s=>{
      s.x+=step*s.dx; s.y+=step*s.dy;
      if (near(s,p,18)) { hit(); return false; }
      return s.y<650;
    });
    if (!p.lives) return;
    this.lasers=this.lasers.filter(l=>{
      l.y-=dt*520;
      const d=this.drones.find(d=>near(l,d,d.type.radius+6));
      if (d) {
        d.hp-=10;
        if (!d.hp) {
          this.drones.splice(this.drones.indexOf(d),1);
          this.kills++;
          this.burst(d.x,d.y);
        }
        return false;
      }
      if (this.boss && this.hp && near(l,{x:this.x,y:180},this.phase===4 ? 25 : 57)) {
        this.hp-=10;
        if (!this.hp) { this.beam=0; this.shots=[]; this.drones=[]; this.lasers=[]; }
        this.burst(l.x,l.y);
        return false;
      }
      return l.y>0;
    });
    this.explosions=this.explosions.filter(e=>(e.age+=dt)<.35);
  }
}
