// Stride phase follows horizontal displacement. During stance the foot travels
// back one metre for each metre of forward motion, then arcs through swing.
export function stepArc(phase:number,length:number){
 const f=phase-Math.floor(phase),stance=.56
 if(f<stance)return {reach:(stance*.5-f)*length,lift:0}
 const u=(f-stance)/(1-stance)
 return {reach:(u*u*(3-2*u)-stance*.5-u*(1-stance))*length,lift:16*u*u*(1-u)*(1-u)}
}

export class Stride{
 phase=0
 weight=0
 private last=-1
 private x=0
 private z=0
 constructor(readonly length:number){}
 advance(time:number,x:number,z:number,active:boolean){
  const dt=time-this.last,travel=Math.hypot(x-this.x,z-this.z)
  if(this.last<0||dt<0||travel>6){
   this.phase=this.weight=0
  }else if(dt>0){
   const moving=active&&travel>.00001
   if(moving)this.phase=(this.phase+travel/this.length)%1
   this.weight+=((moving?1:0)-this.weight)*(1-Math.exp(-19*dt))
  }
  this.x=x;this.z=z;this.last=time
 }
 foot(opposite:boolean){
  const arc=stepArc(this.phase+(opposite?.5:0),this.length)
  return {reach:arc.reach*this.weight,lift:arc.lift*this.weight}
 }
}
