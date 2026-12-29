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
 c.save();c.translate(g.lunar?310:460,410+Math.sin(t*.16)*22);
 const planet=c.createRadialGradient(-45,-30,15,0,0,142);
 planet.addColorStop(0,g.lunar?'#becbda':'#0a1021');planet.addColorStop(.95,'#182840');planet.addColorStop(1,'#8299ac');
 c.globalAlpha=.56;c.fillStyle=planet;c.beginPath();c.arc(0,0,142,0,7);c.fill();
 if(g.lunar){for(const [x,y,r] of [[-58,-36,25],[50,27,36],[-26,74,13],[18,-90,16]])disc(x,y,r,"#26385299");}
 c.restore();
 if(g.rescue){
   c.save(); c.translate(240,700);
   c.fillStyle='#698eac'; c.fill(new Path2D('M-44 20L-32 -12L-10 -18L0 -35L10 -18L32 -12L44 20L0 10Z'));
   c.fillStyle='#c1eced';c.fillRect(-23,-5,46,6);c.fillRect(-36,25,72*g.transport/100,4);c.restore();
 }
 for(const r of g.rocks){
   c.save();c.translate(r.x,r.y);c.rotate(t+r.x);
   const rock=new Path2D('M-24 -10L-12 -23L11 -25L24 -9L19 13L5 25L-13 20L-25 5Z');
   c.fillStyle='#806e60';c.fill(rock);c.strokeStyle='#d9c5a6';c.stroke(rock);
   disc(-6,-9,7,'#554941');disc(8,7,5,'#544740');
   if(r.hp===1){c.strokeStyle='#ffc883';c.lineWidth=2;c.stroke(new Path2D('M-12 -23L2 -3L-6 6L5 25M2 -3L24 -9'));}
   c.restore();
 }
 for(const d of g.drops){
   const color={file:'#75e4f2',pod:'#89ceff',gun:'#f7ca72',shield:'#9dfade',crystal:'#ffe787',beacon:'#d6b2ff'}[d.kind];
   disc(d.x,d.y,19,color);disc(d.x,d.y,16,'#13233a');
   c.fillStyle=color;c.font='bold 22px system-ui';c.textAlign='center';
   c.fillText({file:'▤',pod:'+',gun:'Ⅱ',shield:'S',crystal:'◆',beacon:'◎'}[d.kind],d.x,d.y+7);
 }
 for(const a of g.aliens){
   c.save();c.translate(a.x,a.y);
   if(g.boss){
     c.scale(g.id===3?1.2:1,1);
     for(const side of [-1,1]){
       c.save();c.scale(side,1);
       c.rotate(Math.sin(t*3)*.09);
       const wing=new Path2D('M8 -19L58 -39L71 -16L54 42L40 12L7 25Z');
       c.fillStyle=g.id===7?'#62758b':g.id===3?'#8074a1':'#b67451';c.fill(wing);
       c.strokeStyle='#e2d4bb';c.stroke(wing);
       c.fillStyle='#203048';c.fill(new Path2D('M29 -4L56 -25L50 12Z'));
       disc(48,-4,6,'#f7b48c');c.restore();
     }
     disc(0,0,36,'#131a30');disc(0,0,29,a.flash?'#fff':'#c06055');
     disc(0,0,20,'#30243a');disc(0,0,10+3*Math.sin(t*4),'#ffc38a');
     if(g.sealed){
       disc(0,0,66,'#84cee444');c.strokeStyle='#9cdeed';c.lineWidth=3;c.stroke();
     }
     c.fillStyle='#100f24';c.fillRect(-66,-54,132,7);
     c.fillStyle='#ffaf8e';c.fillRect(-66,-54,132*a.hp/a.max,7);
     c.restore();continue;
   }
   if(g.jammer){
     c.strokeStyle='#ffe787'; c.lineWidth=2;
     c.stroke(new Path2D('M-26 -16V18M26 -16V18M-26 0H26'));
   }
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
 if(g.grace||g.shield){c.strokeStyle='#9cdeed';c.beginPath();c.arc(0,0,30,0,7);c.stroke();}
 c.fillStyle='#8dd7ef';c.beginPath();c.moveTo(-5,16);c.lineTo(0,39+4*Math.sin(t*30));c.lineTo(5,16);c.fill();
 drawShip(c,0,0,1.1);c.restore();
 if(g.id){
   c.fillStyle='#081220dd';c.fillRect(60,0,360,36);
   c.textAlign='center';c.font='bold 17px system-ui';c.fillStyle='#e2d4bb';c.fillText(g.objective,240,24);
 } else if(!g.aliens.length){c.textAlign='center';c.font='24px Georgia';c.fillStyle='#f3dbac';c.fillText('Formation cleared',240,365);}
}
