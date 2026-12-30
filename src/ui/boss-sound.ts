import type {BossCinematic,ShotKind} from '../gameplay/boss-cinematic'

// Original non-musical Foley. Each tuple drives a downward resonance and
// filtered grit. The simulation clock triggers cues even on a slow renderer.
type Cue=[at:number,hz:number,length:number,grit:number]
export const cinematicCues:Record<ShotKind,Cue[]>={
 intro:[[.5,82,1.0,420],[6.15,138,.7,760],[12.2,207,.6,1800],[18.2,169,.8,980],[19.3,110,1.1,980],[23.1,218,.55,1400],[25.2,88,.68,640]],
 'sentinel-transform':[[.1,69,1.15,340],[1.25,126,.65,900],[2.44,87,.9,640],[3.45,181,.5,1750]],
 'beast-transform':[[.1,53,1.2,260],[1.35,115,.67,730],[2.6,179,.72,1360],[3.4,64,1.2,420]],
 completion:[[.1,110,.95,560],[1.5,188,.76,1450],[3.2,229,.7,2300]],
 sentinel:[[.08,74,.94,340],[.54,181,.27,2300],[.96,128,.52,1370],[1.62,92,.64,680],[2.64,66,.71,410]],
 threshold:[[0,82,.86,510],[.49,194,.21,2350],[.83,123,.66,860],[1.49,106,.32,1820],[1.8,77,.44,520]],
 beast:[[.15,61,.91,215],[1,113,.58,1270],[1.65,166,.36,1730],[2.14,89,1.21,380]],
 victory:[[.06,93,.85,620],[.94,148,.59,1440],[1.8,214,.44,2800]]
}
export function bossSound(){
 let ctx:AudioContext|undefined,bus:GainNode|undefined,noise:AudioBuffer|undefined
 let kind:ShotKind|undefined,previous=-1
 function unlock(){
  if(!window.AudioContext)return
  if(!ctx){
   try{ctx=new AudioContext()}catch{return}
   noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.3),ctx.sampleRate)
   const data=noise.getChannelData(0)
   let seed=71
   for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    data[i]=seed/2147483648-1
   }
  }
  if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
 }
 function clear(){
  if(ctx&&bus){
   bus.gain.setTargetAtTime(0,ctx.currentTime,.008)
   const old=bus
   setTimeout(()=>old.disconnect(),70)
  }
  bus=kind=undefined;previous=-1
 }
 function update(d:BossCinematic){
  if(kind!==d.kind||d.elapsed<previous)clear()
  if(!ctx||!noise||!d.kind||ctx.state!=='running')return
  if(!bus){
   kind=d.kind;bus=ctx.createGain();bus.gain.value=.17;bus.connect(ctx.destination)
  }
  for(const [at,hz,len,grit] of cinematicCues[d.kind]){
   if(at<=previous||at>d.elapsed||d.elapsed-at>.25)continue
   const t=ctx.currentTime,end=t+len
   const body=ctx.createOscillator(),air=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
   const env=ctx.createGain()
   body.frequency.setValueAtTime(hz,t);body.frequency.exponentialRampToValueAtTime(hz*.48,end)
   air.buffer=noise;filter.type='lowpass';filter.frequency.setValueAtTime(grit,t)
   filter.frequency.exponentialRampToValueAtTime(110,end)
   air.connect(filter).connect(env);body.connect(env);env.connect(bus)
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.82,t+.028)
   env.gain.exponentialRampToValueAtTime(.001,end)
   body.start(t);air.start(t);body.stop(end);air.stop(end)
  }
  previous=d.elapsed
 }
 return {unlock,update,dispose(){clear();void ctx?.close()}}
}
