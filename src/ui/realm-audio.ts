import type {createMovementScene} from '../rendering/movement-scene'
import type {UiPreferences} from './ui-preferences'
import {channel} from '../gameplay/eldergrove'
import {cinematicCues} from './boss-sound'
type Game=ReturnType<typeof createMovementScene>
export type Track='armoury'|'onslaught'|'endless'|'menu'|'eldergrove'|'sentinel'|'beast'
export function musicFor(menu:boolean,boss?:{kind:'sentinel'|'beast';finished:boolean},shot?:string):Track{
 if(menu)return 'menu'
 if(shot==='sentinel'||shot==='beast')return shot
 return boss&&!boss.finished?boss.kind:'eldergrove'
}
type Cue='cinderRush'|'crystalGrow'|'crystalBreak'|'stoneImpact'|'stoneDebris'|'wind'|'axe'|'spectral'|'ratchet'|'soil'|'grass'|'stone'|'water'|'jump'|'land'|'blade'|'shield'|'hit'|'hurt'|'enemy'|'magic'|'xp'|'coin'|'level'|'chest'|'select'|'forge'|'boss'|'phase'|'victory'|'bird'
type Tone=[frequency:number,duration:number,filter:number,volume:number,noise:number,end:number]
const cues:Record<Cue,Tone>={
 cinderRush:[118,.48,1300,.19,.89,52],crystalGrow:[410,.53,2300,.1,.13,980],crystalBreak:[1310,.22,4200,.18,.73,430],
 stoneImpact:[68,.42,380,.27,.72,27],stoneDebris:[174,.27,1800,.14,.95,53],
 soil:[98,.14,880,.16,.72,54],grass:[75,.14,1200,.15,.9,48],stone:[115,.11,2200,.16,.65,65],water:[265,.27,1700,.22,.9,100],
 jump:[130,.15,760,.15,.7,250],land:[70,.20,660,.25,.80,35],
 wind:[288,.24,1900,.18,.77,81],axe:[196,.26,2600,.22,.77,54],spectral:[740,.36,1450,.13,.23,132],ratchet:[295,.105,3900,.15,.83,84],
 blade:[340,.17,3600,.19,.63,105],shield:[92,.47,1300,.32,.52,42],hit:[145,.11,1500,.16,.5,64],
 hurt:[92,.24,600,.24,.66,52],enemy:[88,.28,810,.18,.75,42],magic:[470,.23,2400,.12,.19,910],
 xp:[950,.09,3500,.12,.02,1450],coin:[1560,.15,6200,.15,.08,1030],level:[440,.35,1800,.19,.02,880],
 chest:[180,.44,1900,.24,.45,610],select:[510,.065,1900,.1,.1,390],forge:[220,.26,4300,.22,.27,540],
 boss:[52,.65,540,.29,.66,34],phase:[98,.53,1300,.26,.43,50],victory:[330,.64,1600,.19,.03,660],bird:[1850,.18,3300,.035,.01,2250]
}
export function realmAudio(game:Game,prefs:()=>UiPreferences){
 let ctx:AudioContext|undefined,master:GainNode,music:GainNode,ambient:GainNode,fx:GainNode,noise:AudioBuffer
 let wind:GainNode,river:GainNode,track:Track|undefined,activeVoices=0,hidden=false,disposed=false
 const entries=new Map<Track,{element:HTMLAudioElement;gain:GainNode;target:number}>()
 const lastCue=new Map<Cue,number>();let lastMix='',lastBoss='',lastShot='',lastShotTime=-1,lastPhase=0,lastMove='',lastLevel=1,lastXP=0,lastCoins=0,lastChests=0,lastUsed=0,lastResult='',distance=0,lastX=0,lastZ=0,grounded=true,birdAt=0
 let clawState='idle'
 let effectsSeen=new WeakSet<object>(),magicSeen=new WeakSet<object>()
 function installNoise(type:BiquadFilterType,frequency:number,destination:GainNode){
  const src=ctx!.createBufferSource(),filter=ctx!.createBiquadFilter(),gain=ctx!.createGain()
  src.buffer=noise;src.loop=true;filter.type=type;filter.frequency.value=frequency;filter.Q.value=.55;gain.gain.value=0
  src.connect(filter).connect(gain).connect(destination);src.start();return gain
 }
 function unlock(){
  if(disposed||hidden||!window.AudioContext)return
  if(!ctx)try{
   ctx=new AudioContext()
   master=ctx.createGain();music=ctx.createGain();ambient=ctx.createGain();fx=ctx.createGain()
   music.connect(master);ambient.connect(master);fx.connect(master);master.connect(ctx.destination)
   master.gain.value=0;music.gain.value=0;ambient.gain.value=0;fx.gain.value=0
   noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*3),ctx.sampleRate)
   const data=noise.getChannelData(0);let seed=193
   for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1}
   wind=installNoise('lowpass',350,ambient);river=installNoise('bandpass',1100,ambient)
  }catch{return}
  if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
 }
 const gains=new WeakMap<GainNode,number>()
 function target(g:GainNode,value:number,seconds=.13){if(ctx&&Math.abs(value-(gains.get(g)??-1))>.003){gains.set(g,value);g.gain.setTargetAtTime(value,ctx.currentTime,seconds)}}
 function select(next:Track){
  if(!ctx||ctx.state!=='running')return
  if(!entries.has(next)){
   const element=new Audio(import.meta.env.BASE_URL+'audio/'+next+'.ogg');element.loop=true;element.preload='auto'
   const g=ctx.createGain();g.gain.value=0;ctx.createMediaElementSource(element).connect(g).connect(music)
   entries.set(next,{element,gain:g,target:0})
  }
  if(track===next)return
  track=next
  for(const [id,e] of entries){
   e.target=id===next?1:0;target(e.gain,e.target,.38)
   if(id===next)void e.element.play().catch(()=>{if(track===next)track=undefined})
   else {const captured=e;setTimeout(()=>{if(!disposed&&captured.target===0)captured.element.pause()},1900)}
  }
 }
 function cue(key:Cue,limit=.12,volume=1,destination?:GainNode,tone?:Tone){
  if(!ctx||ctx.state!=='running'||activeVoices>=12)return
  const now=ctx.currentTime;if(now-(lastCue.get(key)??-100)<limit)return;lastCue.set(key,now)
  const [hz,duration,cut,gain,grit,end]=tone??cues[key],stop=now+duration,env=ctx.createGain()
  const oscillator=ctx.createOscillator(),body=ctx.createGain(),air=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),texture=ctx.createGain()
  const jitter=.94+Math.random()*.12
  oscillator.type=key==='coin'||key==='xp'?'sine':'triangle';oscillator.frequency.setValueAtTime(hz*jitter,now);oscillator.frequency.exponentialRampToValueAtTime(Math.max(20,end*jitter),stop)
  body.gain.value=1-grit;texture.gain.value=grit;filter.type='bandpass';filter.frequency.value=cut*jitter;filter.Q.value=.65
  air.buffer=noise;oscillator.connect(body).connect(env);air.connect(filter).connect(texture).connect(env);env.connect(destination??fx)
  env.gain.setValueAtTime(.001,now);env.gain.exponentialRampToValueAtTime(Math.max(.002,gain*volume),now+.014);env.gain.exponentialRampToValueAtTime(.001,stop)
  activeVoices++;oscillator.start(now);air.start(now,Math.random());oscillator.stop(stop);air.stop(stop)
  oscillator.onended=()=>{activeVoices--;env.disconnect();oscillator.disconnect();air.disconnect();body.disconnect();texture.disconnect();filter.disconnect()}
 }
 function update(_dt:number,menu:boolean,paused:boolean){
  if(!ctx||ctx.state!=='running'||hidden||disposed)return
  const p=prefs(),c=game.combat,m=game.movement,b=game.boss,position=m.position
  const base=musicFor(menu,b,game.cinematic.kind)
  const score=base==='menu'&&document.getElementById('title-screen')?.dataset.page==='characters'?'armoury':
    base!=='eldergrove'||game.cinematic.active||!game.round?.fighting?base:
    game.round.endless?'endless':game.round.wave>=11?'onslaught':base
  select(score)
  const mix=[p.masterVolume,p.musicVolume,p.ambienceVolume,p.effectsVolume,paused,menu,game.cinematic.active].join('|')
  if(mix!==lastMix){lastMix=mix;target(master,p.masterVolume);target(music,p.musicVolume*(paused&&!menu?.58:game.cinematic.active?.7:1));target(ambient,p.ambienceVolume*(menu?.42:paused?.25:1));target(fx,p.effectsVolume)}
  const water=game.gates.inside?0:Math.max(0,1-Math.abs(position.z-channel(position.x))/19)
  target(wind,game.gates.inside?.027:.045+.008*Math.sin(ctx.currentTime*.5),.5);target(river,water*.14,.3)
  if(menu){distance=0;lastX=position.x;lastZ=position.z;return}
  if(!paused&&ctx.currentTime>birdAt&&!game.gates.inside&&!b){cue('bird',2,1,ambient);birdAt=ctx.currentTime+6+Math.random()*9}
  const hook=m.traversal?.grapple
  const claw=hook?.attached?'latched':hook?.tip?'firing':'idle'
  if(!paused&&claw!==clawState){
   if(claw==='firing')cue('ratchet',.06)
   if(claw==='latched')cue('forge',.08,.72)
   clawState=claw
  }
  const moved=Math.hypot(position.x-lastX,position.z-lastZ);lastX=position.x;lastZ=position.z
  if(!paused&&moved<2&&m.grounded&&!game.cinematic.active){distance+=moved;if(distance>1.26){distance%=1.26;cue(game.surface,.17,Math.min(1,.55+Math.hypot(m.velocity.x,m.velocity.z)*.06))}}
  if(!paused&&m.grounded!==grounded){cue(m.grounded?'land':'jump',.15);grounded=m.grounded}
  if(c.run.earned<lastXP||c.run.level<lastLevel){lastXP=lastCoins=lastChests=lastUsed=0;lastLevel=1;effectsSeen=new WeakSet();magicSeen=new WeakSet()}
  if(c.run.earned>lastXP)cue('xp',.18);if(c.run.coins>lastCoins)cue('coin',.23)
  if(c.run.level>lastLevel)cue('level',.4)
  if(c.magic.opened.size>lastChests)cue('chest',.35)
  if(game.exploration.used.size>lastUsed)cue('forge',.35)
  lastXP=c.run.earned;lastCoins=c.run.coins;lastLevel=c.run.level;lastChests=c.magic.opened.size;lastUsed=game.exploration.used.size
  for(const effect of c.effects)if(!effectsSeen.has(effect)){
   effectsSeen.add(effect)
   const earth=(effect.kind==='slam'&&(effect.amount!==2||['Ironclad','Runegolem','Runesmith','Bloodforged'].includes(c.character)))||(effect.kind==='shield'&&effect.radius>2&&['Ironclad','Runegolem','Runesmith'].includes(c.character))
   if(earth){
    // A short low body and a separate stone-grit layer, capped by the shared voice limiter.
    cue('stoneImpact',.25);cue('stoneDebris',.25,.8)
    continue
   }
   const key:Cue=effect.kind==='gust'||effect.kind==='tempest'||effect.kind==='thrust'||c.monk&&(effect.kind==='slash'||effect.kind==='shield'||effect.kind==='block')?'wind':
    effect.kind==='slam'&&effect.amount===2?(c.character==='Runesmith'?'forge':c.character==='Bloodforged'?'axe':'land'):effect.kind==='release'?(c.character==='Scrapling'?'ratchet':c.character==='Frostweaver'?'magic':'spectral'):
    effect.kind==='slash'?(c.character==='Bloodforged'?'axe':c.character==='Rootkeeper'?'land':c.character==='Runesmith'?'forge':'blade'):effect.kind==='shield'||effect.kind==='block'?'shield':effect.kind==='hurt'?'hurt':effect.kind==='slam'||effect.kind==='ram'||effect.kind==='rally'?'enemy':'hit';cue(key,key==='hit'?.09:.18)
  }
  for(const spark of c.magic.sparks)if(!magicSeen.has(spark)){magicSeen.add(spark);cue(spark.shape==='emberWave'?'cinderRush':spark.shape==='crystalSeed'?'crystalGrow':spark.shape==='crystalBurst'?'crystalBreak':'magic',.25,spark.colour==='#ffdf49'?1.45:spark.shape==='ring'?.58:spark.shape==='blade'?.87:.7)}
  const boss=b&&!b.finished?b.kind:''
  if(boss!==lastBoss){if(boss)cue('boss',.6);lastBoss=boss;lastPhase=b?.phase??0}
  else if(boss&&b&&b.phase!==lastPhase){cue('phase',.6);lastPhase=b.phase}
  if(boss&&b&&lastMove!==b.move){if(b.move!=='idle'&&b.move!=='recover')cue('enemy',.6,.82);lastMove=b.move}
  const shot=game.cinematic.kind??''
  if(shot!==lastShot||game.cinematic.elapsed<lastShotTime){lastShot=shot;lastShotTime=-1}
  if(game.cinematic.kind){
   for(const [at,hz,len,grit] of cinematicCues[game.cinematic.kind])if(at>lastShotTime&&at<=game.cinematic.elapsed&&game.cinematic.elapsed-at<.25)
    cue('boss',.04,.84,fx,[hz,len,grit,.23,.65,Math.max(20,hz*.48)])
   lastShotTime=game.cinematic.elapsed
  }
  const result=game.result?.outcome??'';if(result!==lastResult){if(result==='clear')cue('victory',.6);lastResult=result}
 }
 function interaction(event:Event){unlock();if((event.target as HTMLElement|null)?.closest('button,a,select,summary'))cue('select',.08)}
 return {unlock,update,interaction,reveal(rare:boolean){cue(rare?'forge':'magic',.05,rare?1:.66)},visibility(value:boolean){hidden=value;if(value){for(const e of entries.values())e.element.pause();void ctx?.suspend().catch(()=>{})}else{if(ctx)void ctx.resume().catch(()=>{});track=undefined}},
 dispose(){disposed=true;for(const e of entries.values()){e.element.pause();e.element.removeAttribute('src');e.element.load()}void ctx?.close().catch(()=>{})}}
}
