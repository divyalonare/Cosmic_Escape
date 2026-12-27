import { AfterViewInit, Component, ElementRef, Input, OnDestroy, ViewChild } from '@angular/core';
import { drawShip } from '../game/engine/renderer';
import { LEVELS } from '../game/game-config';

@Component({
  selector: 'app-sky',
  template: '<canvas #sky aria-hidden="true"></canvas><canvas #ship class="ship" aria-hidden="true"></canvas>',
  styles: [':host,canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.ship{inset:49% auto auto 50%;width:min(24vw,16dvh);height:auto;translate:-50% -43%}@media(prefers-reduced-motion:no-preference){.ship{animation:hover 4s ease-in-out infinite alternate}}@keyframes hover{to{transform:translateY(-6px)}}']
})
export class SkyComponent implements AfterViewInit, OnDestroy {
  @Input() menu = false;
  @Input() level = 1;

  ngOnChanges() {
    if (this.sky) this.paint(this.sky.nativeElement);
  }
  @ViewChild('sky') sky!: ElementRef<HTMLCanvasElement>;
  @ViewChild('ship') ship!: ElementRef<HTMLCanvasElement>;
  private observer?: ResizeObserver;

  ngAfterViewInit() {
    if (this.menu) {
      const ship = this.ship.nativeElement;
      ship.width = 240;
      ship.height = 320;
      const context = ship.getContext('2d');
      if (context) drawShip(context, 120, 138, 5);
    }
    const canvas = this.sky.nativeElement;
    this.observer = new ResizeObserver(() => this.paint(canvas));
    this.observer.observe(canvas);
  }

  ngOnDestroy() { this.observer?.disconnect(); }

  private paint(canvas: HTMLCanvasElement) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const c = canvas.getContext('2d');
    if (!c || !w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    c.scale(ratio, ratio);
    // A fixed seed keeps the scene stable on resize.
    let seed = 19;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const horizon = h * (this.menu ? .69 : .79);
    const sky = c.createLinearGradient(0, 0, 0, horizon);
    const palette = LEVELS[this.level - 1];
    ['#080e1a', palette.sky, palette.haze, '#53667e', '#b69a82']
      .forEach((color,i) => sky.addColorStop([0,.44,.77,.93,1][i],color));
    c.fillStyle = sky;
    c.fillRect(0,0,w,h);

    const mist = (x:number,y:number,r:number,color:string) => {
      const g = c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);
      g.addColorStop(1,'transparent');
      c.fillStyle = g;
      c.fillRect(x-r,y-r,2*r,2*r);
    };
    for (let i=0; i<160; i++) {
      const x = random()*w;
      mist(x, horizon*(.74-.65*x/w+(random()-.5)*.38), h*(.025+random()*.15),
        i%3 ? '#8689ac0e' : '#080d0e20');
    }
    mist(w/2,horizon,h*.25,'#eac38d99');
    for (let i=0; i<w*h/390; i++) {
      const x=random()*w, y=random()*horizon;
      const size=.38+Math.pow(random(),8)*1.5;
      c.globalAlpha=(.25+.7*random())*(1-y/horizon*.75);
      c.fillStyle=i%4 ? '#e2e4eb' : '#e2c596';
      c.fillRect(x,y,size,size);
      if (size>1.8) {
        c.fillRect(x+.65,y-3,.6,8);
        c.fillRect(x-3,y+.6,8,.6);
      }
    }
    c.globalAlpha=1;
    const radius=Math.min(w,h)*.063;
    c.save();
    c.translate(w*.84,h*(this.menu && w < h ? .365 : .19));
    mist(0,0,radius*2,'#8689ac36');
    const moon=c.createRadialGradient(radius*.26,-radius*.28,0,0,0,radius);
    moon.addColorStop(0,'#142339');
    moon.addColorStop(.77,'#33445c');
    moon.addColorStop(1,'#c9b188');
    c.fillStyle=moon;
    c.beginPath();
    c.arc(0,0,radius,0,2*Math.PI);
    c.fill();
    c.restore();

    // Layered ridges, with a valley below the ship.
    ['#465065','#29394c','#162333','#0a111c','#080d12'].forEach((color,i)=>{
      c.fillStyle=color;
      c.beginPath();
      c.moveTo(0,h);
      const phases=Array.from({length:7},()=>random()*6);
      for(let x=0;x<=w;x++){
        const noise=phases.reduce((sum,p,k)=>sum+Math.sin(x/h*16*2**k+p)*.54**k,0);
        const rise=Math.abs(x/w-.5)*.32;
        c.lineTo(x,horizon+h*(.02+i*.044-rise+noise*.024));
      }
      c.lineTo(w,h);
      c.fill();
    });

  }
}

