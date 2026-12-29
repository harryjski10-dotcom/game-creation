export const north=123, exitZ=22, arenaRadius=35, arenaX=400;
export type Stage='sealed'|'rising'|'open'|'arena'|'leaving'|'exit'|'complete';
export class Gates {
  stage:Stage='sealed';
  progress=0;
  get inside(){return ['arena','leaving','exit','complete'].includes(this.stage);}
  reset(){this.stage='sealed';this.progress=0;}
  unlock(ready:boolean){
    if(!ready||this.stage!=='sealed')return false;
    this.stage='rising';return true;
  }
  victorious(){
    if(this.stage!=='arena')return false;
    this.stage='leaving';this.progress=0;return true;
  }
  step(dt:number,x:number,previousZ:number,z:number){
    if(this.stage==='rising'||this.stage==='leaving'){
      this.progress=Math.min(1,this.progress+dt/1.8);
      if(this.progress>=1)this.stage=this.stage==='rising'?'open':'exit';
      return;
    }
    const line=this.inside?exitZ:north;
    if(Math.abs(x)>2.05||previousZ>=line||z<line)return;
    if(this.stage==='open'){this.stage='arena';this.progress=0;}
    else if(this.stage==='exit')this.stage='complete';
  }
}
