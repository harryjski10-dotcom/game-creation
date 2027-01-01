import {arsenal} from '../ui/arsenal'
import {xpAt} from '../gameplay/expansion'
import {playable,playableCharacters} from '../gameplay/characters'
import {realmAudio} from '../ui/realm-audio'
import {showEnemyMarker} from '../ui/hud-state'
import {uiPreferences,applyUiPreferences} from '../ui/ui-preferences'
import {campaignMenu} from '../ui/campaign'
import {abilityLab} from '../ui/ability-lab'
import {movementMenu} from '../ui/movement-menu';
import { placeName } from '../gameplay/eldergrove';
import { modeFrom, preferenceKey, renderSize } from './graphics';
import { pixelPass } from './pixel-pass';
import { Engine } from '@babylonjs/core/Engines/engine';
import { Vector3, Matrix } from '@babylonjs/core/Maths/math.vector';
import { FixedStepClock } from '../core/fixed-step';
import { RuntimeLifecycle } from '../core/lifecycle';
import {kitFor,presets,type Preset} from '../gameplay/movement-lab'
import {flags,type Mechanics} from '../gameplay/traversal'
import { createMovementScene } from './movement-scene';
import {kinds} from './enemies';
import type {Intent} from '../gameplay/movement';
import { KeyboardInput,keyLabel,keysFor,padButton,buttonLabel,type Action,type PadAction } from '../gameplay/input';
import {ControllerNavigation} from '../ui/controller-navigation';
import {levelMenu} from '../ui/level';
import {bossMenu} from '../ui/boss-menu';
import {explorationMenu} from '../ui/exploration-menu';

type Hooks = { status: (message: string) => void; error: (message: string) => void };

export class GameRuntime {
  private readonly campaign?:ReturnType<typeof campaignMenu>
  private readonly visualTrial=new URLSearchParams(location.search).get('test')==='visual';
  private labAutoAttack?:boolean;
  private animationPreview?:{kind:string,time:number};
  private visualPanel?:HTMLElement;private captureRequested=false;private visualFrames:number[]=[];private lastVisualLabel=0;
  private readonly hudTrial=new URLSearchParams(location.search).get('test')==='hud'
  private readonly bossTrial=location.hash==='#bosses'||new URLSearchParams(location.search).get('test')==='bosses'
  private readonly bosses?:ReturnType<typeof bossMenu>
  private readonly practice=location.hash==='#abilities'||new URLSearchParams(location.search).get('test')==='abilities'
  private readonly chests=location.hash==='#chests'||new URLSearchParams(location.search).get('test')==='chests'
  private readonly explorationTrial=location.hash==='#exploration'||new URLSearchParams(location.search).get('test')==='exploration'
  private readonly exploration?:ReturnType<typeof explorationMenu>
  private workshop?:ReturnType<typeof abilityLab>
  private readonly levels:ReturnType<typeof levelMenu>;
  private readonly lab=location.hash==='#movement'||new URLSearchParams(location.search).get('test')==='movement';
  private removeMenu?:()=>void;
  private readonly engine: Engine;
  private readonly content: ReturnType<typeof createMovementScene>;
  private readonly audio:ReturnType<typeof realmAudio>;
  private readonly clock = new FixedStepClock();
  private readonly lifecycle = new RuntimeLifecycle();
  private readonly hooks: Hooks;
  private readonly selector = document.querySelector<HTMLSelectElement>('#graphics');
  private readonly setPass: ReturnType<typeof pixelPass>;
  private lastFrame: number | null = null;
  private readonly input: KeyboardInput;
  private readonly menuNavigation=new ControllerNavigation();
  private lastPrompt='';private promptClock=0;
  private readonly place = document.querySelector<HTMLElement>('#place');
  private readonly speed = document.querySelector<HTMLElement>('#speed');
  private readonly dash = document.querySelector<HTMLElement>('#dash-status');
  private readonly crowd = document.querySelector<HTMLElement>('#swarm-status');
  private readonly locator = document.querySelector<HTMLElement>('#player-locator');
  private readonly prefs=uiPreferences(()=>localStorage);
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly app=document.querySelector<HTMLElement>('#app');
  private readonly hp=document.querySelector<HTMLProgressElement>('#health');
  private readonly hpValue=document.querySelector<HTMLElement>('#health-value');
  private readonly coins=document.querySelector<HTMLElement>('#coin-count')
  private readonly kills=document.querySelector<HTMLElement>('#kills');
  private readonly survival=document.querySelector<HTMLElement>('#survival');
  private readonly guard=document.querySelector<HTMLElement>('#guard');
  private readonly shield=document.querySelector<HTMLButtonElement>('#shieldquake');
  private readonly shieldState=document.querySelector<HTMLElement>('#shield-state');
  private readonly startRun=document.querySelector<HTMLButtonElement>('#start-run');
  private readonly retry=document.querySelector<HTMLButtonElement>('#retry-run');
  private readonly explore=document.querySelector<HTMLButtonElement>('#explore');
  private readonly defeat=document.querySelector<HTMLElement>('#defeat');
  private readonly score=document.querySelector<HTMLElement>('#final-score');
  private readonly numberLayer=document.querySelector<HTMLElement>('#combat-numbers');
  private readonly numbers:HTMLSpanElement[]=[];
  private readonly tags:HTMLDivElement[]=[];
  private readonly projectPoint=Vector3.Zero();
  private orbitPointer:number|null=null;private orbitX=0;private orbitY=0


  constructor(canvas: HTMLCanvasElement, hooks: Hooks) {
    this.hooks = hooks;
    if (!Engine.isSupported()) throw new Error('WebGL is unavailable on this browser or device.');
    const engine = new Engine(canvas, true, { preserveDrawingBuffer: this.visualTrial, stencil: true });
    this.engine = engine;
    try {
      this.content = createMovementScene(engine,this.lab,this.bossTrial,this.hudTrial||this.visualTrial);
      const query=new URLSearchParams(location.search),name=query.get('kit')??'Ironclad';
      if(!this.lab&&(this.practice||this.chests||['combat','progression'].includes(query.get('test')??''))&&Object.prototype.hasOwnProperty.call(presets,name)){
        const kit=kitFor(name as Preset);
        const moves=query.get('moves')?.split(',');
        if(moves)for(const k of Object.keys(flags) as (keyof Mechanics)[])kit.features[k]=moves.includes(k);
        this.content.movement.setKit(kit);
        this.content.startRun(this.chests||this.practice);
      }
      if(this.explorationTrial&&!this.lab){this.content.startExplorationTrial();this.content.visitTrial('forge:0')}
      this.setPass = pixelPass(this.content.scene.activeCamera!);
    } catch (error) {
      engine.dispose();
      throw error;
    }
    this.content.setCameraMode(this.prefs.values.camera);
    this.audio=realmAudio(this.content,()=>this.prefs.values);
    window.addEventListener('pointerdown',this.audio.interaction);window.addEventListener('keydown',this.audio.interaction);window.addEventListener('click',this.audio.interaction);
    this.input = new KeyboardInput(window,()=>this.prefs.values.controls);
    this.content.combat.autoAttack=this.labAutoAttack??this.prefs.values.controls.autoAttack;
    const resume=()=>{this.input.clear();this.clock.reset();this.lastFrame=null;this.focusGame()}
    this.levels=levelMenu(this.content.combat,()=>this.input.clear(),resume,this.chestAction,this.practice||this.explorationTrial||this.bossTrial||this.chests||this.lab||new URLSearchParams(location.search).has('test'),rare=>this.audio.reveal(rare))
    if(this.hudTrial||(!this.lab&&!this.bossTrial&&!this.practice&&!this.chests&&!this.explorationTrial&&!new URLSearchParams(location.search).has('test')))
      this.campaign=campaignMenu(this.content,resume,()=>this.input.clear(),this.prefs,this.resize,this.hudTrial)
    if(!this.lab&&!this.bossTrial)this.exploration=explorationMenu(this.content,()=>this.input.clear(),resume,this.explorationTrial,this.practice||this.explorationTrial||this.bossTrial||this.chests||this.lab||new URLSearchParams(location.search).has('test'))
    if(this.practice&&!this.lab){
      this.workshop=abilityLab(this.content.combat,()=>this.input.clear(),resume)
      this.workshop.open()
    }
    if(this.bossTrial&&!this.lab)this.bosses=bossMenu(this.content,()=>{this.input.clear();resume()})
    this.app?.classList.toggle('boss-trial',this.bossTrial)
    this.app?.classList.toggle('lab',this.lab);
    if(this.lab)this.removeMenu=movementMenu(this.content,canvas);

    for(let i=0;i<16;i++){
      const span=document.createElement('span');span.className='combat-number';span.hidden=true;
      this.numberLayer?.append(span);this.numbers.push(span);
    }
    for(let i=0;i<38;i++){
      const tag=document.createElement('div');tag.className='character-health';tag.hidden=true
      tag.innerHTML='<progress max="100" value="100"></progress><span></span>'
      this.app?.append(tag);this.tags.push(tag)
    }
    this.startRun?.addEventListener('click',this.begin);
    this.retry?.addEventListener('click',this.begin);
    this.explore?.addEventListener('click',this.exploreMap);
    this.shield?.addEventListener('click',this.activateShield);
    canvas.addEventListener('pointerdown',this.pressAttack);
    canvas.addEventListener('pointermove',this.rotateCamera);
    canvas.addEventListener('contextmenu',this.contextMenu);
    canvas.addEventListener('wheel',this.zoomCamera,{passive:false});
    window.addEventListener('pointerup',this.releaseAttack);
    window.addEventListener('pointercancel',this.releaseAttack);
    window.addEventListener('blur',this.blurPointer);

    if (this.selector) {
      try { this.selector.value = modeFrom(localStorage.getItem(preferenceKey)); }
      catch { this.selector.value = 'Retro'; }
      this.selector.addEventListener('change', this.changeGraphics);
    }
    if(this.visualTrial)this.createVisualPanel();
    window.addEventListener('keydown', this.view);
    window.addEventListener('resize', this.resize);
    this.reduced.addEventListener('change',this.resize);
    document.addEventListener('visibilitychange', this.visibility);
    window.addEventListener('pagehide', this.pagehide);
    window.addEventListener('pageshow', this.visibility);
  }

  private readonly frame = (): void => {
    const now = performance.now();
    const dt = this.lastFrame === null ? 0 : (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    try {
      this.pollControls(Math.min(.1,dt));
      if(document.getElementById("forge-wheel"))return
      this.audio.update(dt,!!this.campaign?.preview,!!this.campaign?.paused||this.content.combat.paused||!!this.workshop?.active||!!this.exploration?.active);
      if(this.campaign?.preview){
        this.content.render(1,Math.min(dt,.05),0,this.campaign.turn)
        return
      }
      if(this.campaign?.paused)return
      this.campaign?.update()
      if(this.campaign?.paused)return;
      if(this.workshop?.active||this.exploration?.active)return;
      if(this.content.combat.paused){this.levels.update();return;}
      this.content.combat.autoAttack=this.labAutoAttack??this.prefs.values.controls.autoAttack;
      const { alpha } = this.clock.advance(dt, (step) => this.content.update(step, this.content.cameraInput(this.previewIntent(this.input.sample(),step))));
      this.content.render(alpha, dt);
      if(this.visualTrial)this.visualFrame(dt);
      this.campaign?.update()
      const m=this.content.movement;
      const stage=this.content.gates.stage;
      const name=stage==='sealed'?(!this.content.round?.endless&&Math.hypot(m.position.x,m.position.z-123)<14?'North Gate · Sealed':placeName(m.position.x,m.position.z)):
        stage==='rising'?'The North Gate rises…':stage==='open'?'Walk north through the amber gate':
        stage==='arena'?(this.bossTrial||this.campaign?'Ancient Forest Beast · Collect healing crystals':'Hollow King arena · G to simulate victory'):stage==='leaving'?'The return gate rises…':
        stage==='exit'?'Walk north through the turquoise gate':'Realm complete · P to reset';
      if(this.place && this.place.textContent!==name)this.place.textContent=name;
      if(this.speed) this.speed.textContent = Math.hypot(m.velocity.x,m.velocity.z).toFixed(1)+' m/s';
      if(this.crowd)this.crowd.textContent=this.content.swarmActive?String(this.content.swarmCount):'Off';
      if(this.locator){
        const canvas=this.engine.getRenderingCanvas(),cam=this.content.scene.activeCamera;
        if(this.content.focusNeeded&&cam&&canvas){
          const p=this.content.playerPosition,point=Vector3.Project(new Vector3(p.x,p.y+2.40,p.z),Matrix.IdentityReadOnly,
            this.content.scene.getTransformMatrix(),cam.viewport.toGlobal(canvas.clientWidth,canvas.clientHeight));
          const visible=point.z>=0&&point.z<=1&&point.x>5&&point.y>5&&point.x<canvas.clientWidth-5&&point.y<canvas.clientHeight-5;
          this.locator.hidden=!visible;
          if(visible)this.locator.style.transform='translate3d('+Math.round(point.x)+'px,'+Math.round(point.y)+'px,0) translate(-50%,-50%) rotate(45deg)';
        }else this.locator.hidden=true;
      }
      const cameraLabel=document.querySelector('#camera-label');if(cameraLabel&&cameraLabel.textContent!==this.content.cameraMode)cameraLabel.textContent=this.content.cameraMode;
      this.combatHud();this.healthTags(alpha);this.levels.update();this.exploration?.update();this.bosses?.update();
      if(this.dash) this.dash.textContent = m.cooldown>0 ? m.cooldown.toFixed(1)+'s' : 'Ready';
    } catch (error) {
      this.dispose();
      this.hooks.error(error instanceof Error ? error.message : 'Rendering failed.');
    }
  };

  private previewIntent(input:Intent,dt:number):Intent{
    const p=this.animationPreview;if(!p)return input
    const first=p.time===0;p.time+=dt
    const c=this.content.combat
    const finished=p.kind==='attack'?!first&&c.combo===0&&!c.swinging:p.time>2.4
    if(finished&&!(p.kind==='block'&&this.visualPanel?.querySelector<HTMLInputElement>('[data-guard]')?.checked)){this.animationPreview=undefined;return input}
    const at=(t:number)=>p.time>=t&&p.time-dt<t
    if(p.kind==='tempest')return {x:0,z:0,sprint:false,dash:false,jump:false,block:p.time<.78,attack:at(.72)}
    if(p.kind==='backflip'||p.kind==='twist')return {x:first&&p.kind==='twist'?1:0,z:first&&p.kind==='backflip'?-1:0,sprint:false,dash:first,jump:false}
    if(['wall','frontflip','tuck'].includes(p.kind)){
      const wall=p.kind==='wall'
      return {x:0,z:p.time<(wall?.44:.64)?1:0,sprint:false,dash:false,jump:first||((wall||p.kind==='tuck')&&at(.4))}
    }
    const angle=p.kind==='turn'?p.time*3.4:0
    const moving=['walk','run','sprint','turn','slide'].includes(p.kind)
    return {x:Math.sin(angle),z:moving?Math.cos(angle)*(p.kind==='walk'?.35:1):0,sprint:p.kind==='sprint',
      jump:first&&p.kind==='jump',dash:first&&p.kind==='dodge',roll:first&&p.kind==='roll',slide:p.kind==='slide',
      attack:p.kind==='attack'&&!c.swinging,block:p.kind==='block'||p.kind==='blockImpact',ability:first&&p.kind==='ability'}
  }
  private createVisualPanel(){
    const panel=document.createElement('aside');panel.id='visual-workshop'
    panel.innerHTML='<h2>Character &amp; visual lab</h2><label>Character <select data-character>'+playableCharacters.map(id=>'<option>'+id+'</option>').join('')+'</select></label><label>Mastery level <select data-mastery><option>1</option><option>5</option><option>10</option><option>15</option><option>20</option><option>25</option><option>30</option><option>35</option><option>40</option><option>45</option><option>50</option></select></label><label>Movement <select data-preset><option value="">Character default</option>'+Object.keys(presets).map(id=>'<option>'+id+'</option>').join('')+'</select></label><output data-character-stats></output><label>Area <select data-fixture><option value="bank">South Bank</option><option value="hamlet">Blackwater Hamlet</option><option value="court">Verdant Court</option><option value="eastwatch">Eastwatch Ruins</option><option value="chapel">Chapel</option><option value="meadow">Stag Meadow</option><option value="encounter">Seven enemy lineup</option><option value="lodge">Lodge</option><option value="interior">Lodge interior</option><option value="river">River centre</option><option value="riverbank">Wading bank</option></select></label><label>Graphics <select data-graphics><option>Retro</option><option>Smooth</option></select></label><label>Camera <select data-camera><option value="Normal">Tactical near</option><option value="Close">Third-person</option><option value="Tactical">Tactical wide</option></select></label><button data-reset>Reset framing</button><button data-horde>200-enemy stress test</button><details><summary>Enemy &amp; animation testing</summary><label>Enemy <select data-enemy>'+kinds.map(k=>'<option>'+k+'</option>').join('')+'</select></label><label>Number <input data-count type="number" min="1" max="200" value="1"></label><label>Single-target distance (m) <input data-distance type="number" min="1" max="26" step="0.5" value="3.2"></label><label><input data-hold type="checkbox"> Stationary target</label><button data-spawn>Spawn selected</button><label>Animation <select data-animation><option value="idle">Idle</option><option value="seal">Ashen Seal reveal</option><option value="walk">Walk</option><option value="run">Run</option><option value="turn">Turning run</option><option value="sprint">Sprint</option><option value="jump">Jump and land</option><option value="dodge">Dash</option><option value="roll">Roll</option><option value="slide">Slide</option><option value="attack">Full weapon combo</option><option value="block">Defensive stance</option><option value="blockImpact">Guard impact</option><option value="ability">Innate ability</option><option value="hit">Hit reaction</option><option value="defeat">Defeat</option></select></label><button data-preview>Play selected animation</button><label><input data-auto type="checkbox"> Auto attack</label><label><input data-guard type="checkbox"> Hold block preview</label><output data-pose></output></details><button data-capture>Save screenshot</button><output data-metrics>Measuring…</output><small>WASD · C switch · right drag orbit · wheel zoom</small>'
    this.visualPanel=panel;this.app?.append(panel);this.app?.classList.add('visual-trial')
    const box=panel.querySelector<HTMLSelectElement>('[data-fixture]')!,graphics=panel.querySelector<HTMLSelectElement>('[data-graphics]')!,camera=panel.querySelector<HTMLSelectElement>('[data-camera]')!
    const mastery=panel.querySelector<HTMLSelectElement>('[data-mastery]')!
    const setLevel=()=>{const level=Number(mastery.value);const c=this.content.combat;c.run.mastery=xpAt(level);c.attunement.excluded=0;c.signature.reset();c.hp=c.maxHP}
    mastery.onchange=()=>{setLevel();this.focusGame()}
    const reset=()=>{this.animationPreview=undefined;this.content.visualFixture(box.value);setLevel();this.content.resetCameraOrbit();this.content.setCameraMode(camera.value as 'Normal'|'Close'|'Tactical');this.content.combat.invincible=true;this.visualFrames=[];this.focusGame()}
    const character=panel.querySelector<HTMLSelectElement>('[data-character]')!,preset=panel.querySelector<HTMLSelectElement>('[data-preset]')!
    character.onchange=()=>{if(playable(character.value)){this.content.selectCharacter(character.value);preset.value='';showWindMoves();reset()}}
    preset.onchange=()=>{if(preset.value&&Object.hasOwn(presets,preset.value))this.content.devPreset(preset.value as Preset);else if(playable(character.value))this.content.selectCharacter(character.value);reset()}
    box.onchange=reset;graphics.value=this.selector?.value??'Retro'
    // The normal graphics engine config is reused. No duplicate map or renderer.
    graphics.onchange=()=>{if(this.selector)this.selector.value=graphics.value;this.resize();this.visualFrames=[];this.focusGame()}
    camera.value='Normal';camera.onchange=()=>{this.content.setCameraMode(camera.value as 'Normal'|'Close'|'Tactical');this.visualFrames=[];this.focusGame()}
    panel.querySelector<HTMLButtonElement>('[data-reset]')!.onclick=reset
    panel.querySelector<HTMLButtonElement>('[data-horde]')!.onclick=()=>{this.animationPreview=undefined;this.content.fullHorde();this.content.combat.invincible=true;this.visualFrames=[];this.focusGame()}
    panel.querySelector<HTMLButtonElement>('[data-capture]')!.onclick=()=>{this.captureRequested=true;this.focusGame()}

    const enemy=panel.querySelector<HTMLSelectElement>('[data-enemy]')!,count=panel.querySelector<HTMLInputElement>('[data-count]')!,animation=panel.querySelector<HTMLSelectElement>('[data-animation]')!
    const wind=document.createElement('optgroup')
    wind.label='Windstrider'
    for(const [kind,name] of Object.entries({frontflip:'Running frontflip',backflip:'Gale Step · backflip',twist:'Gale Step · aerial twist',tuck:'Double jump · somersault',wall:'Lodge wall run and dismount',tempest:'Whirlwind Guard to Tempest Sweep'}))wind.append(new Option(name,kind))
    const showWindMoves=()=>{
      if(character.value==='Windstrider')animation.append(wind)
      else {if(wind.contains(animation.selectedOptions[0]??null))animation.value='idle';wind.remove()}
    }
    showWindMoves()
    panel.querySelector<HTMLButtonElement>('[data-spawn]')!.onclick=()=>{this.animationPreview=undefined;this.content.devEncounter(enemy.value as typeof kinds[number],Number(count.value)||1,Number(panel.querySelector<HTMLInputElement>('[data-distance]')!.value),panel.querySelector<HTMLInputElement>('[data-hold]')!.checked);setLevel();this.focusGame()}
    panel.querySelector<HTMLButtonElement>('[data-preview]')!.onclick=()=>{
      const kind=animation.value
      if(kind==='wall')this.content.resetCameraOrbit()
      this.content.visualFixture(kind==='wall'?'wall':'meadow');this.content.combat.invincible=true
      guard.checked=false;this.animationPreview={kind,time:0}
      if(kind==='seal'||kind==='hit'||kind==='defeat'||kind==='blockImpact')this.content.devReaction(kind==='blockImpact'?'block':kind)
      this.focusGame()
    }
    const auto=panel.querySelector<HTMLInputElement>('[data-auto]')!,guard=panel.querySelector<HTMLInputElement>('[data-guard]')!
    auto.checked=this.prefs.values.controls.autoAttack;auto.onchange=()=>{this.labAutoAttack=auto.checked;this.focusGame()}
    guard.onchange=()=>{if(guard.checked){this.animationPreview={kind:'block',time:0};this.focusGame()}else this.animationPreview=undefined}
    reset()
  }
  private visualFrame(dt:number){
    if(dt>0&&dt<1){this.visualFrames.push(dt*1000);if(this.visualFrames.length>90)this.visualFrames.shift()}
    const now=performance.now();if(now-this.lastVisualLabel>500&&this.visualFrames.length){
      this.lastVisualLabel=now;const sorted=this.visualFrames.slice().sort((a,b)=>a-b),mid=sorted[Math.floor(sorted.length*.5)]!,p95=sorted[Math.floor(sorted.length*.95)]!
      const output=this.visualPanel?.querySelector<HTMLOutputElement>('[data-metrics]');if(output)output.value=Math.round(1000/mid)+' fps median · '+p95.toFixed(1)+' ms p95 · '+this.content.swarmCount+' enemies · terrain '+this.content.terrainStreaming.loaded+' loaded / '+this.content.terrainStreaming.pending+' queued'
      const stats=this.visualPanel?.querySelector<HTMLOutputElement>('[data-character-stats]'),c=this.content.combat
      const hook=this.content.movement.traversal?.grapple
      const travel=hook?(hook.attached?'Swinging · release to coast':hook.tip?'Firing claw':hook.missed?'Release and aim towards a tall object':'Hold grapple towards a tree or tower')+' · ':''
      if(stats)stats.value=(c.monk?'Gale Step · dodge / Tempest Sweep · block + attack / ':travel)+c.spec.weapon+' · '+c.spec.guard+' · '+c.attackRange+' m · '+c.swordDamage+' base damage · '+c.maxHP+' HP · '+c.spec.ability+' '+c.shieldDamage+' dmg · '+c.dealt+' total dealt'+(this.content.devTarget?' · Target '+this.content.devTarget.distance.toFixed(1)+' m: '+this.content.devTarget.hp+'/'+this.content.devTarget.max+' HP':'')
      const pose=this.visualPanel?.querySelector<HTMLOutputElement>('[data-pose]');if(pose)pose.value='Combo '+(c.combo||(c.swinging?c.comboCount:0))+' · swing '+this.content.combat.swingProgress.toFixed(2)+' · guard '+Math.round(this.content.combat.blockBlend*100)+'%'
    }
    if(this.captureRequested){
      this.captureRequested=false;const canvas=this.engine.getRenderingCanvas();if(!canvas)return
      const name='ashwrought-'+this.content.graphicsMode.toLowerCase()+'-'+this.content.cameraMode.toLowerCase()+'.png'
      canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},'image/png')
    }
  }
  private readonly chestAction=()=>{
    this.content.openChest();this.levels.update()
  }
  private readonly focusGame=()=>this.engine.getRenderingCanvas()?.focus({preventScroll:true});
  private readonly begin=()=>{this.input.clear();if(this.campaign){this.campaign.open();return}if(this.content.swarmActive&&!this.content.combat.defeated)this.content.toggleSwarm();else this.content.startRun(this.chests||this.practice);this.focusGame();};
  private readonly exploreMap=()=>{this.input.clear();this.content.update(1/60,{x:0,z:0,sprint:false,jump:false,dash:false,reset:true});this.focusGame();};
  private readonly activateShield=()=>{this.input.triggerAbility();this.focusGame();};
  private pollControls(dt:number){
    let pad:Gamepad|null=null
    try{pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard')??null}catch{/* unsupported browser */}
    this.input.poll(pad)
    const modal=[...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)??null
    if(modal?.id==="forge-wheel"&&pad){const x=pad.axes[2]??0,y=pad.axes[3]??0;if(Math.hypot(x,y)>.55){const i=(8+Math.round(Math.atan2(x,-y)*4/Math.PI))%8;modal.querySelector<HTMLButtonElement>("[data-slot=\""+i+"\"]")?.focus()}}
    this.menuNavigation.update(pad,dt,modal)
    if(modal){this.app?.setAttribute('data-input-device',this.input.device);this.input.clear();return}
    const action=(a:Action)=>this.input.consume(a)
    if(action('pause')){if(this.content.cinematic.active)this.content.skipCinematic();else this.campaign?.pauseRun()}
    if(this.content.cinematic.active||this.campaign?.paused||this.content.combat.paused||this.workshop?.active||this.exploration?.active)return
    const c=this.content.combat
    if(action("arsenal")&&c.smith&&!c.forgeTime&&!c.defeated&&!this.campaign?.preview){this.input.clear();document.exitPointerLock?.();arsenal(c,()=>{this.input.clear();this.clock.reset();this.focusGame()});return}
    if(action('map'))this.campaign?.showMap()
    if(action('camera'))this.switchCamera()
    if(action('interact'))this.interact()
    const cam=this.input.cameraMotion(dt);if(cam.x||cam.y)this.content.orbitCamera(cam.x,cam.y);if(cam.zoom)this.content.zoomCamera(cam.zoom)
    const device=this.input.device,controls=this.prefs.values.controls
    const signature=device+JSON.stringify(controls.keys)+JSON.stringify(controls.buttons)
    this.promptClock+=dt;
    if(this.lastPrompt!==signature||this.promptClock>.3){
      this.promptClock=0;const changed=this.lastPrompt!==signature;
      this.lastPrompt=signature;if(changed&&device==='controller')this.audio.interaction(new Event('gamepad'))
      this.app?.setAttribute('data-input-device',device);
      const labels:Record<string,string>={}
      for(const a of ['attack','block','ability','special','interact','camera','map','pause','jump','dodge','sprint'] as const){
        labels[a]=device==='controller'?buttonLabel(padButton(a as PadAction,controls)):keyLabel(keysFor(a,controls)[0]??'Unbound')
      }
      for(const el of document.querySelectorAll<HTMLElement>('[data-input-action]')){const a=el.dataset.inputAction!;if(labels[a])el.textContent=labels[a]!}
      const status=document.querySelector('#input-device');if(status)status.textContent=device==='controller'?'Controller':'Keyboard / mouse'
    }
  }
  private interact(){this.content.scanInteractions();if(this.content.exploration.nearby&&this.exploration)this.exploration.open();else this.chestAction()}
  private switchCamera(){this.content.toggleView();this.prefs.set('camera',this.content.cameraMode);const label=document.querySelector('#camera-label');if(label)label.textContent=this.content.cameraMode}
  private readonly pressAttack=(event:PointerEvent)=>{
    if(this.campaign?.paused||this.content.cinematic.active)return
    if(event.button===1||event.button===0&&event.altKey){
      event.preventDefault();this.orbitPointer=event.pointerId;this.orbitX=event.clientX;this.orbitY=event.clientY
      ;(event.currentTarget as HTMLCanvasElement)?.setPointerCapture(event.pointerId);return
    }
    if(event.button===2){event.preventDefault();this.focusGame();this.input.setBlock(true)}
    if(event.button===0){this.focusGame();this.input.setAttack(true)}
  };
  private readonly rotateCamera=(event:PointerEvent)=>{
    if(this.campaign?.paused||this.content.cinematic.active)return
    const sensitivity=this.prefs.values.controls.sensitivity
    if(this.orbitPointer===event.pointerId){this.content.orbitCamera((event.clientX-this.orbitX)*sensitivity,(event.clientY-this.orbitY)*sensitivity);this.orbitX=event.clientX;this.orbitY=event.clientY}
    else if(this.prefs.values.controls.freeLook&&event.pointerType==='mouse')this.content.orbitCamera(event.movementX*sensitivity,event.movementY*sensitivity)
  }
  private readonly zoomCamera=(event:WheelEvent)=>{if(this.campaign?.paused||this.content.cinematic.active)return;event.preventDefault();this.content.zoomCamera(event.deltaY)}
  private readonly contextMenu=(event:MouseEvent)=>event.preventDefault()
  private readonly releaseAttack=(event:PointerEvent)=>{if(event.type==='pointercancel'||event.button===1||event.button===0)this.orbitPointer=null;if(event.type==='pointercancel'||event.button===0)this.input.setAttack(false);if(event.type==='pointercancel'||event.button===2)this.input.setBlock(false)};
  private readonly blurPointer=()=>{this.orbitPointer=null;this.input.clear()};
  private healthTags(alpha:number){
    const cam=this.content.scene.activeCamera,canvas=this.engine.getRenderingCanvas()
    let count=0
    const used:{x:number,y:number}[]=[]
    if(this.prefs.values.enemyBars&&cam&&canvas&&!this.lab&&!this.content.cinematic.active&&!this.content.combat.defeated&&(this.content.round||this.content.swarmActive||this.content.boss)){
      const viewport=cam.viewport.toGlobal(canvas.clientWidth,canvas.clientHeight),matrix=this.content.scene.getTransformMatrix()
      for(const m of this.content.healthMarkers(alpha)){
        if(count>=this.tags.length)break
        if(this.campaign&&!showEnemyMarker(m))continue
        this.projectPoint.set(m.x,m.y,m.z)
        const point=Vector3.Project(this.projectPoint,Matrix.IdentityReadOnly,matrix,viewport)
        if(point.z<0||point.z>1||point.x<35||point.x>canvas.clientWidth-35||point.y<28||point.y>canvas.clientHeight-20)continue
        let y=point.y
        // Keep labels readable without covering their neighbours.
        for(let n=0;n<3&&used.some(p=>Math.abs(p.x-point.x)<65&&Math.abs(p.y-y)<22);n++)y-=23
        if(y<25||used.some(p=>Math.abs(p.x-point.x)<60&&Math.abs(p.y-y)<20))continue
        used.push({x:point.x,y})
        const tag=this.tags[count++]!,bar=tag.querySelector('progress')!,name=tag.querySelector('span')!
        tag.hidden=false;tag.classList.toggle('friendly',m.player)
        bar.value=100*m.hp/m.max
        name.textContent=m.name
        tag.style.transform='translate3d('+Math.round(point.x)+'px,'+Math.round(y)+'px,0) translate(-50%,-100%)'
      }
    }
    for(;count<this.tags.length;count++)this.tags[count]!.hidden=true
  }
  private combatHud(){
    const c=this.content.combat,seconds=Math.floor(c.elapsed),time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    this.app?.classList.toggle('in-combat',!!this.content.round||this.content.swarmActive);
    if(this.hp){this.hp.max=c.maxHP;this.hp.value=c.hp;}
    if(this.hpValue)this.hpValue.textContent=c.hp+' / '+c.maxHP;
    if(this.coins&&this.coins.textContent!==String(c.run.coins)){
      this.coins.textContent=String(c.run.coins)
      const purse=this.coins.closest('#purse')
      if(c.run.coins&&!this.reduced.matches&&!this.prefs.values.reducedMotion&&purse){
        purse.classList.add('received')
        purse.addEventListener('animationend',()=>purse.classList.remove('received'),{once:true})
      }
    }
    if(this.kills)this.kills.textContent=String(c.kills);
    if(this.survival)this.survival.textContent=time;
    const hook=this.content.movement.traversal?.grapple,controls=this.prefs.values.controls
    const hookLabel=hook?(hook.attached?'Swinging':hook.tip?'Firing':hook.missed?'No anchor':(this.input.device==='controller'?buttonLabel(padButton('grapple',controls)):keyLabel(keysFor('grapple',controls)[0]??'Unbound'))+' · Hold grapple')+' · ':''
    if(this.guard)this.guard.textContent=(c.monk?'Tempest '+(c.tempestCooldown>0?c.tempestCooldown.toFixed(1)+'s':'ready')+' · ':hookLabel)+(c.blocking?'Blocking · ':'')+(c.guard===3?'Charged':c.guard+' / 3');
    if(this.shield){this.shield.disabled=c.cooldown>0||c.defeated;const label=this.shield.querySelector('span')?.firstChild;if(label&&label.textContent!==c.spec.ability)label.textContent=c.spec.ability;}
    if(this.shieldState)this.shieldState.textContent=c.cooldown>0?c.cooldown.toFixed(1)+'s':'Ready';
    if(this.startRun){this.startRun.textContent=this.campaign?(this.content.round?'Save & leave':'Main menu'):this.content.swarmActive?'End survival':'Start survival';}
    if(!this.campaign&&this.defeat&&this.defeat.hidden===c.defeated){
      this.defeat.hidden=!c.defeated;
      if(c.defeated){this.input.clear();if(this.score)this.score.textContent=c.kills+' defeated · '+time+' survived · Run level '+c.run.level+' · '+c.run.coins+' coins · +'+c.run.earned+((this.practice||this.explorationTrial||this.bossTrial||this.chests||this.lab||new URLSearchParams(location.search).has('test'))?' practice XP':' run XP · '+c.character+' Lv '+c.run.masteryLevel);this.retry?.focus();}
    }
    const cam=this.content.scene.activeCamera,canvas=this.engine.getRenderingCanvas();
    let n=0;
    if(this.prefs.values.damageNumbers&&cam&&canvas){
      const viewport=cam.viewport.toGlobal(canvas.clientWidth,canvas.clientHeight),matrix=this.content.scene.getTransformMatrix();
      for(let i=c.effects.length-1;i>=0&&n<this.numbers.length;i--){
        const e=c.effects[i]!;if(e.amount<=0||!['hit','defeat','hurt','block'].includes(e.kind))continue;
        this.projectPoint.set(e.x+this.content.worldOffset,e.y+((this.reduced.matches||this.prefs.values.reducedMotion)?0:(1-e.life/e.total)*.72),e.z);
        const point=Vector3.Project(this.projectPoint,Matrix.IdentityReadOnly,matrix,viewport);
        if(point.z<0||point.z>1||point.x<8||point.x>canvas.clientWidth-8||point.y<8||point.y>canvas.clientHeight-8)continue;
        const el=this.numbers[n++]!;el.hidden=false;el.dataset.kind=e.kind;const crit=e.yaw===1&&(e.kind==='hit'||e.kind==='defeat');el.dataset.critical=String(crit);el.textContent=crit?'✦ '+e.amount:e.kind==='block'?'Guard −'+e.amount:e.kind==='hurt'?'−'+e.amount:String(e.amount);
        el.style.transform='translate3d('+Math.round(point.x)+'px,'+Math.round(point.y)+'px,0) translate(-50%,-50%)';
        el.style.opacity=String(Math.min(1,e.life*5));
      }
    }
    for(;n<this.numbers.length;n++)this.numbers[n]!.hidden=true;
  }
  private readonly view = (event: KeyboardEvent): void => {
    if(event.repeat||event.ctrlKey||event.metaKey||event.altKey||event.target===this.selector)return
    const target=event.target as HTMLElement|null
    if(target?.isContentEditable||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(target?.tagName??''))return
    const action=this.input.actionFor(event.code)
    if(this.campaign?.paused)return
    if(action==='pause'&&this.content.cinematic.active){event.preventDefault();this.content.skipCinematic();this.input.clear();this.focusGame();return}
    if(this.content.cinematic.active||this.content.combat.paused||this.workshop?.active||this.exploration?.active)return;
    // Consume keyboard shortcuts here for immediate camera/interaction response;
    // controller actions use the identical methods in pollControls.
    if(action==='camera'){event.preventDefault();this.input.consume(action);this.switchCamera();return}
    if(this.lab)return
    if(action==='pause'||action==='map'||action==='interact'){
      event.preventDefault();this.input.consume(action)
      if(action==='pause')this.campaign?.pauseRun();else if(action==='map')this.campaign?.showMap();else this.interact()
      return
    }
    if(action==='reset'&&this.content.combat.defeated){this.input.consume(action);if(this.campaign)this.begin();else this.exploreMap();return}
    if(this.campaign&&action==='reset'){this.input.consume(action);this.begin();return}
    if(action==='grapple'&&event.code==='KeyG'&&this.content.combat.character!=='Scrapling'&&!this.campaign){this.content.preview();return}
    if(action)return
    if(this.campaign&&['KeyG','KeyH','KeyJ'].includes(event.code)){if(event.code==='KeyH')this.begin();return}
    if(event.code==='KeyG')this.content.preview()
    if(event.code==='KeyH')this.content.toggleSwarm()
    if(event.code==='KeyJ')this.content.fullHorde()
  };

  private readonly resize = (): void => {
    if (this.lifecycle.state === 'disposed') return;
    const canvas = this.engine.getRenderingCanvas();
    if (!canvas) return;
    const mode = modeFrom(this.selector?.value ?? null);
    this.setPass(mode);
    const reduce=this.reduced.matches||this.prefs.values.reducedMotion;
    applyUiPreferences(this.prefs.values,this.reduced.matches,document.documentElement);
    this.content.setVisualMode(mode,reduce);
    const size = renderSize(canvas.clientWidth, canvas.clientHeight, mode);
    this.engine.setSize(size.width, size.height);
    canvas.style.imageRendering = mode === 'Retro' ? 'pixelated' : 'auto';
  };

  private readonly changeGraphics = (): void => {
    this.resize();
    try { localStorage.setItem(preferenceKey, modeFrom(this.selector?.value ?? null)); }
    catch { /* Rendering still works with browser storage disabled. */ }
    this.engine.getRenderingCanvas()?.focus({preventScroll:true});
  };

  private readonly visibility = (): void => {
    this.audio.visibility(document.hidden);
    if (document.hidden) {this.content.checkpoint(true);this.pause();}
    else this.start();
  };

  private readonly pagehide = (event: PageTransitionEvent): void => {
    this.content.checkpoint(true)
    if (event.persisted) this.pause();
    else this.dispose();
  };

  start(): void {
    if (document.hidden || !this.lifecycle.start()) return;
    this.lastFrame = null;
    this.clock.reset();
    this.resize();
    this.engine.runRenderLoop(this.frame);
    this.hooks.status(this.lab?'Ironclad · Practice course':'Eldergrove · Ironclad');
  }

  pause(): void {
    if (!this.lifecycle.pause()) return;
    this.engine.stopRenderLoop(this.frame);
    this.lastFrame = null;
    this.clock.reset();
    this.input.clear();
    this.hooks.status('Renderer paused');
  }

  dispose(): void {
    if (!this.lifecycle.dispose()) return;
    this.engine.stopRenderLoop(this.frame);
    window.removeEventListener('keydown', this.view);
    window.removeEventListener('resize', this.resize);
    this.reduced.removeEventListener('change',this.resize);
    document.removeEventListener('visibilitychange', this.visibility);
    this.campaign?.dispose()
    window.removeEventListener('pagehide', this.pagehide);
    window.removeEventListener('pageshow', this.visibility);
    this.clock.reset();
    this.selector?.removeEventListener('change', this.changeGraphics);
    this.startRun?.removeEventListener('click',this.begin);
    this.retry?.removeEventListener('click',this.begin);
    this.explore?.removeEventListener('click',this.exploreMap);
    this.shield?.removeEventListener('click',this.activateShield);
    this.engine.getRenderingCanvas()?.removeEventListener('pointerdown',this.pressAttack);
    this.engine.getRenderingCanvas()?.removeEventListener('pointermove',this.rotateCamera);this.engine.getRenderingCanvas()?.removeEventListener('wheel',this.zoomCamera);this.engine.getRenderingCanvas()?.removeEventListener('contextmenu',this.contextMenu);
    window.removeEventListener('pointerdown',this.audio.interaction);window.removeEventListener('keydown',this.audio.interaction);window.removeEventListener('click',this.audio.interaction);this.audio.dispose();
    window.removeEventListener('pointerup',this.releaseAttack);
    window.removeEventListener('pointercancel',this.releaseAttack);
    window.removeEventListener('blur',this.blurPointer);
    this.numbers.forEach(n=>n.remove());this.tags.forEach(n=>n.remove());
    this.bosses?.dispose();this.workshop?.dispose();this.exploration?.dispose();this.levels.dispose();this.removeMenu?.();this.input.dispose();
    this.visualPanel?.remove();this.content.scene.dispose();
    this.engine.dispose();
  }
}
