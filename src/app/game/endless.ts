export const supplies = ['gun','shield','rapid','repair'] as const;
export const sectors = ['Dawn','Meridian','Haven','Solstice','Northstar'];

// One evacuation per five levels. The convoy number keeps increasing after the first rescue.
export function transmission(wave:number) {
  const convoy=Math.floor(wave/5);
  const name=sectors[convoy%sectors.length];
  return [
    convoy===0?'Lyra · Dawn is carrying the last hospital crew. Hold the line.':
      'Lyra · Convoy '+convoy+' is safe. '+name+' needs an escort.',
    'ORBIT · Scouts traced '+name+' to the jump gate.',
    'Lyra · Their engines are cold. Buy me time to restart them.',
    'Nova · I have their attention. Get '+name+' moving!',
    'ORBIT · A carrier is blocking the gate. Bring it down.'
  ][wave%5];
}

export function flightTilt(gamma:number,beta:number,rotation:number,sensitivity:number){
  const axis=(v:number)=>Math.sign(v)*Math.min(1,Math.max(0,Math.abs(v)-3)*sensitivity/2200);
  const x=axis(gamma),y=axis(beta);
  switch(rotation){
    case 90:return {x:y,y:-x};
    case 180:return {x:-x,y:-y};
    case 270:return {x:-y,y:x};
    default:return {x,y};
  }
}
