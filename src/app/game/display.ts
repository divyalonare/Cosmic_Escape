export const modes = ['auto','saver','balanced','high'] as const;
export type Mode=typeof modes[number];

export function display(mode:Mode,width:number,density:number,logicalWidth:number){
  const scale=mode==='auto'?Math.min(2,Math.max(1,Math.ceil(width*density/logicalWidth*2)/2)):
    mode==='saver'?1:mode==='balanced'?1.5:2;
  return {scale,fps:mode==='saver'?30:mode==='high'?120:60};
}

// Retain fractional frame time on displays whose refresh rate doesn't divide evenly.
export class FrameClock {
  private next=0;
  private interval=0;
  reset(fps:number){this.next=0;this.interval=1000/fps;}
  due(now:number){
    if(now+0.5<this.next)return false;
    this.next=(now-this.next>=this.interval?now:this.next)+this.interval;
    return true;
  }
}
