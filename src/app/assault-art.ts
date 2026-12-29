import {Assault} from './game/assault';
import {drawShip} from './game/engine/renderer';

const shells=[
 'M-21 -12L-7 -5L0 -11L7 -5L21 -12L16 4L6 11L0 18L-6 11L-16 4Z',
 'M-20 0Q-19 -21 0 -17Q20 -21 20 0L12 15L6 9L0 20L-6 9L-12 15Z',
 'M-23 13L-16 -15L-5 -9L0 -18L5 -9L16 -15L23 13L11 4L5 16L-5 16L-11 4Z'
].map(s=>new Path2D(s));
const colors=['#e0a568','#84c3ac','#aea6df'];
export function paint(c:CanvasRenderingContext2D,g:Assault,animate:boolean){
 c.setTransform(2,0,0,2,0,0);
 const t=animate?g.time:0;
 const disc=(x:number,y:number,r:number,color:string)=>{
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
 };
 const sky=c.createLinearGradient(0,0,340,760);
 sky.addColorStop(0,'#0a1225');sky.addColorStop(.55,'#203550');sky.addColorStop(1,'#090f1f');
 c.fillStyle=sky;c.fillRect(0,0,480,760);
 for(let i=1;i<210;i++){
   const z=1+i%3;
   disc(i*181%479,(i*i*23+t*z*21)%760,z*.4,'#e1effa72');
 }
 c.save();c.translate(460,410+Math.sin(t*.16)*22);
 const planet=c.createRadialGradient(-45,-30,15,0,0,142);
 planet.addColorStop(0,'#0a1021');planet.addColorStop(.95,'#182840');planet.addColorStop(1,'#8299ac');
 c.globalAlpha=.56;c.fillStyle=planet;c.beginPath();c.arc(0,0,142,0,7);c.fill();c.restore();
 for(const a of g.aliens){
   c.save();c.translate(a.x,a.y);
   c.rotate(a.dive>0?.14:Math.sin(t*3+a.index)*.08);
   c.strokeStyle='#090f1f';c.lineWidth=2;
   c.fillStyle=a.flash&&animate?'#fff4dd':colors[g.pattern];
   c.fill(shells[g.pattern]);c.stroke(shells[g.pattern]);
   for(const side of [-1,1]){
     c.save();c.scale(side,1);c.rotate(.18*Math.sin(t*6+a.index));
     c.beginPath();c.moveTo(8,-4);c.lineTo(24,-14);c.lineTo(18,4);c.lineTo(10,8);
     c.fillStyle='#33425a';c.fill();c.strokeStyle=colors[g.pattern];c.stroke();c.restore();
   }
   disc(0,1,8,'#111c2d');disc(0,3,4,'#ff927d');disc(1,2,1.5,'#fff1cc');
   if(a.max>1){c.fillStyle='#101522';c.fillRect(-14,-24,28,3);c.fillStyle=colors[g.pattern];c.fillRect(-14,-24,28*a.hp/a.max,3);}
   c.restore();
 }
 for(const s of g.bolts){c.fillStyle='#6ddae899';c.fillRect(s.x-3,s.y,6,20);c.fillStyle='#d7ffff';c.fillRect(s.x-1,s.y,2,14);}
 for(const s of g.shots){disc(s.x,s.y,9,'#ff795655');disc(s.x,s.y,6,'#ff7459');disc(s.x,s.y,3,'#fff0be');}
 for(const s of g.sparks){
   c.globalAlpha=1-s.age/.4;
   for(let j=0;j<12;j++){
     const r=animate?s.age*(60+j*8):12;
     disc(s.x+Math.cos(j*2.4)*r,s.y+Math.sin(j*2.4)*r,3,'#ffd095');
   }
 }
 c.globalAlpha=1;
 c.save();c.translate(g.player.x,g.player.y);c.rotate(animate?g.bank:0);
 if(g.grace){c.strokeStyle='#9cdeed';c.beginPath();c.arc(0,0,30,0,7);c.stroke();}
 c.fillStyle='#8dd7ef';c.beginPath();c.moveTo(-5,16);c.lineTo(0,39+4*Math.sin(t*30));c.lineTo(5,16);c.fill();
 drawShip(c,0,0,1.1);c.restore();
 if(!g.aliens.length){c.textAlign='center';c.font='24px Georgia';c.fillStyle='#f3dbac';c.fillText('Formation cleared',240,365);}
}
