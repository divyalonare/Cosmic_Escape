import { Player } from '../entities/player';
import { GAME_CONFIG } from '../game-config';
import { POWERS, PowerUp } from '../entities/power-up';
import type { Crystal } from '../entities/crystal';
import { Asteroid } from '../entities/asteroid';

// Reuse the fixed silhouettes across frames. Coordinates and light still change.
const paths = new Map<string, Path2D>();
export function shape(data: string): Path2D {
  let path = paths.get(data);
  if (!path) {
    path = new Path2D(data);
    paths.set(data, path);
  }
  return path;
}

// The same hull is drawn at two scales on the menu and during flight.
export function drawShip(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const paint = (color: string, path: string) => {
    ctx.fillStyle = color;
    ctx.fill(shape(path));
  };

  paint('#101116', 'M0 -25 L7 0 L20 15 V24 L0 17 L-20 24 V15 L-7 0Z');
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    paint('#c89768', 'M2 17 L4 33 L6 17Z M10 17 L11 26 L12 17Z');
    paint('#f2dbac', 'M3 18 L4 26 L5 18Z');
    paint('#b6afa1', 'M4 -2 L20 15 V21 L5 15Z');
    paint('#47525f', 'M6 6 L19 18 L6 14Z');
    paint('#c89768', 'M17 10 L20 14 V23 L17 20Z');
    paint('#24394c', 'M8 1 L11 -2 L13 7 V18 H8Z');
    paint('#e2d4bb', 'M9 2 L11 -2 V14 L9 13Z');
    paint('#c89768', 'M8 12 H13 V15 H8Z');
    paint(side === 1 ? '#bdb9b2' : '#f0e5cf', 'M0 -25 Q7 -13 7 12 L5 18 H0Z');
    paint('#594435', 'M5 2 L6 14 L3 17Z');
    ctx.restore();
  }
  paint('#0f1931', 'M0 -15 Q5 -7 3 0 L0 3 L-3 0 Q-5 -7 0 -15Z');
  paint('#587099', 'M0 -13 L-2 -2 L2 -4Z');
  paint('#c89768', 'M0 4 L2 15 H-2Z');
  ctx.restore();
}

export class Renderer {
  animated = true;
  private stars = Array.from({ length: 60 }, () => ({
    x: Math.random() * GAME_CONFIG.width, y: Math.random() * GAME_CONFIG.height,
    depth: .25 + Math.random() * .75
  }));
  constructor(private ctx: CanvasRenderingContext2D) {}

  drawBackground(seconds: number): void {
    // Only clear the moving layer. The sky is painted once behind it.
    this.ctx.clearRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);
    if (!this.animated) return;
    const c = this.ctx;
    c.save();
    c.fillStyle = '#e2d4bb';
    for (const star of this.stars) {
      const y = (star.y + seconds * 42 * star.depth) % GAME_CONFIG.height;
      c.globalAlpha = star.depth * .58;
      c.fillRect(star.x, y, star.depth, 2.5 * star.depth);
    }
    c.restore();
  }

  battle(b: import('../combat').Combat) {
    const c = this.ctx;
    c.save();
    const disc = (x:number,y:number,r:number,color:string) => {
      c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill();
    };
    if (b.boss) {
      c.fillStyle='#111929'; c.fillRect(57,100,246,31);
      c.fillStyle='#eea889'; c.fillRect(64,122,232*b.hp/1600,5);
      c.font='bold 12px system-ui'; c.textAlign='center';
      c.fillText('AEGIS-09   '+Math.ceil(b.hp/16)+'%'+(b.phase===4?'   AIM AT CORE':''),180,116);
      if (b.beam) {
        c.save();
        c.strokeStyle=b.beam<1.5?'#ffa58c':'#ff7065';
        c.lineWidth=b.beam<1.5?2:12;
        if (b.beam<1.5) {
          c.fillText('SWEEP '+(b.lane<180?'→':'←'),180,320);
          c.setLineDash([8,6]);
        }
        c.beginPath(); c.moveTo(b.x,180); c.lineTo(b.beamX,560); c.lineTo(b.beamX,640); c.stroke();
        c.restore();
      }
      if (!b.hp) {
        c.globalAlpha=Math.max(0,1-b.collapse/1.2);
        for(let i=0;i<32;i++){
          const distance=(this.animated ? b.collapse : .45)*(54+i*4);
          disc(b.x+Math.cos(i*2.4)*distance,180+Math.sin(i*2.4)*distance,3+i%9,i%2?'#e2bd78':'#ee8866');
        }
        c.restore();
        return;
      }
      c.save(); c.translate(b.x,180);
      for (const side of [-1,1]) {
        c.save(); c.scale(side,1);
        c.fillStyle=b.phase===4?'#394657':'#79869c'; c.strokeStyle='#bec6ce';
        const hull=shape('M0 -39L42 -26L74 -42L84 38L62 20L46 50L18 31L0 46Z');
        c.fill(hull); c.stroke(hull);
        c.fillStyle='#24394c'; c.fill(shape('M27 -6L66 -29L71 10L54 0L46 29Z'));
        c.fillStyle='#e2b58b'; c.fillRect(45,13,7,30);
        c.restore();
      }
      disc(0,0,35,'#101929'); disc(0,0,24,b.stun?'#80e5f1':b.phase===4?'#ffe599':'#c76858');
      disc(0,0,12,'#ffdfad');
      if(this.animated) c.rotate(b.time);
      c.strokeStyle='#e2d4bb'; c.lineWidth=3;
      for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.strokeRect(-4,-32,8,5);}
      c.restore();
    }
    for (const d of b.drones) {
      c.save(); c.translate(d.x,d.y);
      const r=d.type.radius;
      c.scale(r/20,r/20);
      c.fillStyle=b.stun?'#85bbcb':d.type.name==='Heavy'?'#b08769':'#8996ac';
      c.strokeStyle='#172132'; c.lineWidth=2;
      const body=shape(d.type.name==='Hunter'?'M-19 12L-10 -16L0 -6L10 -16L19 12L0 21Z':
        d.type.name==='Heavy'?'M-22 -9L-13 -19H13L22 -9V13L10 20H-10L-22 13Z':
        d.type.name==='Sentinel'?'M-20 0L0 -21L20 0L8 8V22H-8V8Z':'M-22 -13L0 -5L22 -13L12 10L0 17L-12 10Z');
      c.fill(body); c.stroke(body);
      disc(0,0,9,'#152137'); disc(0,1,5,'#ff957a');
      c.fillStyle='#ffd3a6'; c.fillRect(-16,-26,32*d.hp/d.type.hp,2);
      c.restore();
    }
    for (const l of b.lasers) {
      c.fillStyle='#82d5e7'; c.fillRect(l.x-2,l.y-8,4,16);
      c.fillStyle='#fff'; c.fillRect(l.x-1,l.y-8,2,12);
    }
    for (const s of b.shots) {disc(s.x,s.y,7,'#de594c');disc(s.x,s.y,3,'#ffe3aa');}
    if (b.stun) {
      c.strokeStyle='#86e9fb'; c.strokeRect(2,2,356,636);
      c.fillStyle='#aff'; c.textAlign='center'; c.fillText('EMP · '+Math.ceil(b.stun)+'s',180,380);
    }
    for (const e of b.explosions) {
      c.globalAlpha=1-e.age/.35;
      for(let i=0;i<8;i++) disc(e.x+Math.cos(i*.785)*e.age*92,e.y+Math.sin(i*.785)*e.age*92,4,'#ffbe78');
    }
    c.restore();
  }

  outpost(seconds: number, scan: number, x: number, y: number) {
    this.lunar(seconds);
    const c=this.ctx;
    c.save();
    c.translate(115,205);
    c.rotate(-.28);
    c.fillStyle='#19283e';
    c.strokeStyle='#8593a6';
    const base=shape('M-130 -7H130V7H-130Z M-86 -29H-38V29H-86Z M38 -29H86V29H38Z');
    c.fill(base); c.stroke(base);
    for (const r of [32,48]) {
      c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.stroke();
    }
    c.fillStyle='#e2d4bb'; c.textAlign='center'; c.fillText('LUNAR-7',0,4);
    c.restore();
    if (scan > 0) {
      c.save(); c.strokeStyle='#83d4daba'; c.lineWidth=2;
      c.beginPath(); c.arc(x,y,this.animated ? 20 + (5-scan)*125 : 70,0,Math.PI*2); c.stroke();
      c.restore();
    }
  }

  archive(item: import('../mission').Target) {
    const c=this.ctx;
    c.save(); c.translate(item.x,item.y);
    c.fillStyle='#183c50'; c.strokeStyle='#99ffff'; c.lineWidth=2;
    c.beginPath();c.arc(0,0,20,0,Math.PI*2);c.fill();c.stroke();
    c.stroke(shape('M-9 -12H3L9 -6V12H-9Z M-5 -3H5M-5 2H5M-5 7H2'));
    c.restore();
  }

  lunar(seconds: number, fuel?: number) {
    const c = this.ctx;
    c.save();
    const disc = (x:number,y:number,r:number,color:string) => {
      c.fillStyle=color;
      c.beginPath();
      c.arc(x,y,r,0,Math.PI*2);
      c.fill();
    };
    c.globalAlpha=.83;
    disc(66,157,21,'#7ba1bc');
    disc(60,151,10,'#73958c');
    disc(73,160,7,'#d1d7cf');
    // Keep a margin inside the portrait canvas even on a wide display.
    const zoom = this.animated ? .88 + Math.min(60,seconds) / 200 : .88;
    c.translate(GAME_CONFIG.width - 16 - 104 * zoom, 273);
    c.scale(zoom,zoom);
    const shade=c.createRadialGradient(-55,-42,4,0,0,104);
    shade.addColorStop(0,'#b7bcc8');
    shade.addColorStop(.7,'#47525f');
    shade.addColorStop(1,'#10182a');
    c.fillStyle=shade;
    c.beginPath(); c.arc(0,0,104,0,Math.PI*2); c.fill();
    for(const [x,y,r] of [[-53,-29,20],[-22,-66,10],[-69,20,9],[0,20,24],[28,-39,14],[-28,57,11]]) {
      disc(x,y,r,'#b7bcc87a'); disc(x+2,y-2,r,'#24394c88');
    }
    c.restore();
    if (fuel === undefined) return;
    c.save();
    c.font='bold 12px system-ui';
    c.textAlign='center';
    c.fillStyle='#0f1931';
    c.fillRect(86,104,188,31);
    c.fillStyle=fuel<20?'#ff988a':'#e2bd78';
    c.fillText((fuel<20?'LOW FUEL':'FUEL')+'  '+Math.ceil(fuel)+'%',180,118);
    c.fillRect(94,124,1.72*fuel,4);
    if(seconds>=55) {
      c.strokeStyle='#e2d4bb88';
      c.setLineDash([9,13]);
      c.stroke(shape('M30 640L132 160M330 640L228 160'));
    }
    c.restore();
  }

  drawAsteroid(rock: Asteroid): void {
    const c = this.ctx;
    c.save();
    if (rock.kind === 'node') {
      c.translate(rock.x,rock.y);
      c.fillStyle='#512d41'; c.strokeStyle='#ffa491'; c.lineWidth=2;
      c.beginPath();c.arc(0,0,rock.radius,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle='#ffe5b7';c.fill(shape('M3 -13L-9 2H-1L-4 13L9 -2H1Z'));
      c.restore();return;
    }
    if (rock.kind !== 'rock') {
      if (rock.kind === 'wreck' && rock.y < 165) {
        c.fillStyle='#ffb085'; c.font='bold 20px system-ui';
        c.fillText('!',rock.x,156);
      }
      c.translate(rock.x,rock.y);
      c.rotate(rock.rotation);
      c.scale(rock.radius/20,rock.radius/20);
      c.fillStyle='#62758b'; c.strokeStyle='#d3d8de'; c.lineWidth=1;
      const body=shape(rock.kind==='wreck'?'M-22 12L-9 -6L-5 -21L5 -16L9 -4L22 11L8 9L3 18L-4 13L-10 16L-8 7Z':'M-23 -9H-8V9H-23ZM8 -9H23L18 1L23 9H8ZM-8 -3H8V3H-8Z');
      c.fill(body); c.stroke(body);
      c.fillStyle='#c9b188'; c.fillRect(-5,-7,10,14);
      c.restore(); return;
    }
    c.translate(rock.x, rock.y);
    c.scale(rock.radius, rock.radius);
    c.rotate(rock.rotation);

    // Keep the sunlight at the upper left as the surface turns.
    const angle = -rock.rotation - Math.PI * 0.75;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const light = c.createLinearGradient(dx, dy, -dx, -dy);
    light.addColorStop(0, '#e2d4bb');
    light.addColorStop(0.28, '#9b8b7c');
    light.addColorStop(0.63, '#535964');
    light.addColorStop(1, '#232a38');

    c.beginPath();
    for (const point of rock.outline) c.lineTo(point.x, point.y);
    c.closePath();
    c.fillStyle = light;
    c.fill();
    c.lineWidth = 0.035;
    c.strokeStyle = '#c9b188cc';
    c.stroke();
    c.clip();

    for (const [x, y, radius] of [[-.3, -.19, .26], [.36, -.32, .14], [.21, .35, .2], [-.42, .42, .08]]) {
      c.beginPath();
      c.arc(x, y, radius, 0, 2 * Math.PI);
      c.fillStyle = '#10111660';
      c.fill();
      c.beginPath();
      c.arc(x, y, radius, angle + 2, angle + 4.28);
      c.strokeStyle = '#e2d4bb77';
      c.stroke();
    }
    c.restore();
  }

  drawTarget(item: import('../mission').Target, elapsed: number, fuel = false) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(item.x, item.y);
    if (fuel) {
      ctx.fillStyle='#e2bd78'; ctx.strokeStyle='#101116'; ctx.lineWidth=2;
      ctx.fillRect(-7,-18,14,6); ctx.fillRect(-12,-13,24,29);
      ctx.strokeRect(-12,-13,24,29);
      ctx.fillStyle='#24394c';ctx.fill(shape('M1 -10L-7 3H-1L-3 12L7 -2H2Z'));
      ctx.strokeStyle='#f6edda'; ctx.beginPath();ctx.arc(0,0,21,0,Math.PI*2);ctx.stroke();
      ctx.restore();return;
    }
    ctx.strokeStyle = item.beacon ? '#d5adff' : '#86d8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 21 + (this.animated ? Math.sin(elapsed * 5)*2 : 0), 0, Math.PI*2);
    ctx.stroke();
    const body = shape(item.beacon ? 'M0 -17L13 0L0 17L-13 0Z' : 'M-10 -10L-6 -14H6L10 -10V10L6 14H-6L-10 10Z');
    ctx.fillStyle = item.beacon ? '#633998' : '#226493';
    ctx.fill(body);
    ctx.stroke(body);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke(shape(item.beacon ? 'M0 -7L5 0L0 7L-5 0Z' : 'M-6 0H6M0 -6V6'));
    ctx.restore();
  }

  drawCrystal(item: Crystal): void {
    const c = this.ctx;
    c.save();
    c.translate(item.x, item.y);
    c.rotate(item.rotation);
    c.scale(item.radius, item.radius);
    c.shadowColor = '#c9b18888';
    c.shadowBlur = 10;
    c.fillStyle = '#e2bd78';
    c.fill(shape('M0 -1.15 L.83 0 L0 1.15 L-.83 0Z'));
    c.shadowBlur = 0;
    c.fillStyle = '#fff0bf';
    c.fill(shape('M0 -1.15 L0 0 L-.83 0Z'));
    c.fillStyle = '#a96f40';
    c.fill(shape('M0 0 L.83 0 L0 1.15Z'));
    c.restore();
  }

  drawPower(item: PowerUp): void {
    const c = this.ctx;
    const power = POWERS[item.kind];
    c.save();
    c.translate(item.x, item.y);
    c.beginPath();
    c.arc(0, 0, item.radius, 0, 2 * Math.PI);
    c.fillStyle = '#101929';
    c.fill();
    c.strokeStyle = power.color;
    c.lineWidth = 1.5;
    c.stroke();
    c.lineJoin = 'round';
    const icon = shape(power.path);
    c.fillStyle = power.color + '40';
    c.fill(icon);
    c.stroke(icon);
    c.restore();
  }

  drawBurst(x: number, y: number, progress: number, label: string): void {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.globalAlpha = 1 - progress;
    c.fillStyle = '#e2bd78';
    c.font = 'bold 13px system-ui';
    c.textAlign = 'center';
    const margin = c.measureText(label).width / 2 + 3;
    c.fillText(label, Math.max(margin - x, Math.min(0, GAME_CONFIG.width - margin - x)), -18 - progress * 25);
    for (let i = 0; i < 10; i++) {
      c.rotate(Math.PI / 5);
      c.fillStyle = i % 2 ? '#c89768' : '#e2d4bb';
      c.fillRect(9 + progress * (i % 2 ? 25 : 35), -1, 4, 2);
    }
    c.restore();
  }

  drawPlayer(player: Player, shield: boolean, time: number, direction: number): void {
    if (player.lives === 0) return;
    if (shield || player.protectionLeft > 0) {
      const c = this.ctx;
      c.save();
      c.globalAlpha = shield ? 1 : Math.min(1, player.protectionLeft * 3);
      c.beginPath();
      c.arc(player.x, player.y, 31, 0, 2 * Math.PI);
      c.fillStyle = shield ? '#a7cedb29' : '#c8976829';
      c.fill();
      c.strokeStyle = shield ? '#a7cedb' : '#c89768';
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
    }
    const c = this.ctx;
    c.save();
    c.translate(player.x, player.y);
    if (this.animated) {
      c.rotate(direction * .085);
      const flame = 39 + Math.sin(time * 27) * 3 + Math.abs(direction) * 6;
      const trail = c.createLinearGradient(0, 20, 0, flame);
      trail.addColorStop(0, '#edc385ad');
      trail.addColorStop(1, '#c8976800');
      c.fillStyle = trail;
      for (const x of [-4, 4]) {
        c.beginPath();
        c.moveTo(x - 2, 20);
        c.lineTo(x + 2, 20);
        c.lineTo(x, flame);
        c.fill();
      }
    }
    drawShip(c, 0, 0, player.width / 40);
    c.restore();
  }
}
