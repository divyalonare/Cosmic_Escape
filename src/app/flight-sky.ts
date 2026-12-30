// The landscape spans the viewport. Only the transparent layer above it uses flight coordinates.
export function drawSky(canvas:HTMLCanvasElement,id:number,maxScale=2){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  // Limit the static layer to about 16 MiB on high-density tablets.
  const scale=Math.min(maxScale,window.devicePixelRatio||1,Math.sqrt(4194304/(w*h)));
  canvas.width=w*scale;canvas.height=h*scale;
  const c=canvas.getContext('2d')!;
  c.scale(scale,scale);
  let seed=704;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
  const jupiter=[8,9,12,13].includes(id), moon=id>=4&&id<=7;
  function haze(x:number,y:number,r:number,color:string){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  c.fillStyle='#060c19';c.fillRect(0,0,w,h);
  haze(w*.28,h*.55,w*.7,'#1a3450');
  haze(w*.87,h*.3,h*.89,jupiter?'#784936':'#324569');
  for(let i=0;i<290;i++){
    const x=rand()*w,y=h*(.76-.55*x/w+(rand()+rand()-1)*.42);
    haze(x,y,(.02+rand()*.2)*h,i%3?'#89aace0d':'#907aba13');
  }
  for(let i=0;i<w*h/480;i++){
    const x=rand()*w,y=rand()*h,r=.3+rand()**5*1.65;
    c.fillStyle=rand()<.8?'#d6e8ff':'#ffdfa2';c.globalAlpha=.22+rand()*.66;
    c.fillRect(x,y,r,r);
    if(i%113===0){c.fillRect(x-3,y,7,.7);c.fillRect(x,y-3,.7,7);}
  }
  c.globalAlpha=1;
  const radius=Math.min(w*.145,h*.225);
  c.save();c.translate(w*.79,h*.31);c.rotate(-.24);c.scale(radius,radius);
  haze(0,0,1.35,jupiter?'#ffbe88':'#a2cdff');
  c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.clip();
  c.fillStyle=jupiter?'#bb8561':moon?'#92a2b6':'#34749a';c.fillRect(-1,-1,2,2);
  if(moon){
    for(let i=0;i<250;i++){
      const x=rand()*2-1,y=rand()*2-1,r=.004+rand()**6*.14;
      for(const offset of [.012,0]){
        c.fillStyle=offset?'#d8deea61':'#53647a99';c.beginPath();c.arc(x,y+offset,r,0,7);c.fill();
      }
    }
  }else{
    for(let i=0;i<360;i++){
      const y=rand()*2-1,x=jupiter?-1:rand()*2-1;
      c.strokeStyle=jupiter?(i%2?'#ffe3b22d':'#7537193d'):'#b8d4dc45';
      c.lineWidth=rand()*.045;c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(x+.3,y+rand()*.12,jupiter?1:x+rand()*.42,y+.045);c.stroke();
    }
    if(jupiter){c.fillStyle='#ac5538';c.beginPath();c.ellipse(-.46,.32,.21,.095,0,0,7);c.fill();}
  }
  const shade=c.createRadialGradient(-.85,-.55,.01,-.85,-.55,1.74);
  shade.addColorStop(0,'#fff1d566');shade.addColorStop(.4,'#0a162340');shade.addColorStop(.71,'#081024ed');shade.addColorStop(1,'#060c19');
  c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
  // A distant illuminated horizon across the bottom edge.
  const R=w*1.8+h,cy=R+h*.87;
  const limb=c.createRadialGradient(w*.32,cy,R-h*.1,w*.32,cy,R+h*.13);
  for(const [at,color] of [[0,'#050a14'],[.39,'#15273c'],[.43,jupiter?'#e0ac74':'#9abbd1'],[.46,'#628cad88'],[1,'transparent']] as const)limb.addColorStop(at,color);
  c.fillStyle=limb;c.fillRect(0,h*.72,w,h*.28);
}
