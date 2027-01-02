// Forty finite encounters, with a sanctuary after the Sentinel at wave 20.
export type Phase='first'|'sentinel'|'rest'|'second'|'gate'|'beast'|'exit'
export const waveQuota=(wave:number)=>Math.min(20,3+wave)
export const WAVE_BREAK=240
export class Round {
 endless=false
 // Seconds of active play. Pause, rewards and cinematics never advance this clock.
 encounterIn=45+Math.random()*40
 postponeEncounter(){this.encounterIn=55+Math.random()*65}
 phase:Phase='first'
 ticks=0 // Retain legacy checkpoint milestones.
 defeated=0
 breakTicks=0
 get wave(){return this.endless?Math.floor(this.ticks/900)+1:Math.min(40,Math.floor(this.ticks/900)+1)}
 get fighting(){return this.phase==='first'||this.phase==='second'}
 get total(){return waveQuota(this.wave)}
 get remaining(){return Math.max(0,this.total-this.defeated)}
 get completed(){if(this.endless)return Math.floor(this.ticks/900);return this.phase==='first'||this.phase==='second'?this.wave-1:this.phase==='sentinel'||this.phase==='rest'?20:40}
 get activeCap(){
  if(this.endless)return Math.min(22,4+Math.floor(this.wave*.8))
  // Introduce one new slot at a time after the three tutorial waves.
  return Math.min(Math.max(3,this.wave),4+Math.floor(this.wave/3),12)
 }
 get reinforcementDelay(){return this.endless?.52:this.wave<=3?1.15:.85}
 // Extend collection during the existing respite, with no extra XP or currency.
 // Derive the radius from saved ticks so resuming cannot award the same drop twice.
 get pickupSweep(){
  if(this.endless||!this.fighting||this.breakTicks<=0)return 0
  return Math.min(8,(WAVE_BREAK-this.breakTicks)/15)
 }
 step(kills=0){
  if(this.phase==='rest'){
   if(++this.ticks>=18720){this.phase='second';this.ticks=18000;this.breakTicks=0}
   return
  }
  if(!this.fighting)return
  if(this.breakTicks>0){this.breakTicks--;return}
  if(this.endless){
   // A burst can kill the last foe of one quota and fill the next.
   if(Number.isSafeInteger(kills)&&kills>0)this.defeated+=kills
   while(this.defeated>=this.total){
    const quota=this.total
    const waves=quota===waveQuota(this.wave+1)?Math.floor(this.defeated/quota):1
    this.defeated-=waves*quota
    this.ticks+=waves*900
   }
   return
  }
  this.defeated=Math.min(this.total,this.defeated+Math.max(0,kills))
  if(this.remaining)return
  this.defeated=0
  this.ticks=this.wave*900
  if(this.ticks===18000)this.phase='sentinel'
  else if(this.ticks===36000)this.phase='gate'
  else this.breakTicks=WAVE_BREAK
 }
 win(){
  if(this.endless)return false
  if(this.phase==='sentinel')this.phase='rest'
  else if(this.phase==='beast')this.phase='exit'
  else return false
  return true
 }
}
