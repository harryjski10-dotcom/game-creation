// Simulation time only. A checkpoint rebuilds transient actors at the current encounter.
export type Phase='first'|'sentinel'|'rest'|'second'|'gate'|'beast'|'exit'
export class Round {
 phase:Phase='first'
 ticks=0
 get wave(){return Math.min(40,Math.floor(this.ticks/900)+1)}
 step(){
  if(this.phase==='first'&&++this.ticks===18000)this.phase='sentinel'
  else if(this.phase==='rest'&&++this.ticks===18720){this.phase='second';this.ticks=18000}
  else if(this.phase==='second'&&++this.ticks===36000)this.phase='gate'
 }
 win(){
  if(this.phase==='sentinel')this.phase='rest'
  else if(this.phase==='beast')this.phase='exit'
  else return false
  return true
 }
}
