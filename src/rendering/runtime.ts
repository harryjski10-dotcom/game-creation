import { placeName } from '../gameplay/eldergrove';
import { modeFrom, preferenceKey, renderSize } from './graphics';
import { pixelPass } from './pixel-pass';
import { Engine } from '@babylonjs/core/Engines/engine';
import { Vector3, Matrix } from '@babylonjs/core/Maths/math.vector';
import { FixedStepClock } from '../core/fixed-step';
import { RuntimeLifecycle } from '../core/lifecycle';
import { createMovementScene } from './movement-scene';
import { KeyboardInput } from '../gameplay/input';

type Hooks = { status: (message: string) => void; error: (message: string) => void };

export class GameRuntime {
  private readonly engine: Engine;
  private readonly content: ReturnType<typeof createMovementScene>;
  private readonly clock = new FixedStepClock();
  private readonly lifecycle = new RuntimeLifecycle();
  private readonly hooks: Hooks;
  private readonly selector = document.querySelector<HTMLSelectElement>('#graphics');
  private readonly setPass: ReturnType<typeof pixelPass>;
  private lastFrame: number | null = null;
  private readonly input: KeyboardInput;
  private readonly place = document.querySelector<HTMLElement>('#place');
  private readonly speed = document.querySelector<HTMLElement>('#speed');
  private readonly dash = document.querySelector<HTMLElement>('#dash-status');
  private readonly crowd = document.querySelector<HTMLElement>('#swarm-status');
  private readonly locator = document.querySelector<HTMLElement>('#player-locator');
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(canvas: HTMLCanvasElement, hooks: Hooks) {
    this.hooks = hooks;
    if (!Engine.isSupported()) throw new Error('WebGL is unavailable on this browser or device.');
    const engine = new Engine(canvas, false, { preserveDrawingBuffer: false, stencil: true });
    this.engine = engine;
    try {
      this.content = createMovementScene(engine);
      this.setPass = pixelPass(this.content.scene.activeCamera!);
    } catch (error) {
      engine.dispose();
      throw error;
    }
    this.input = new KeyboardInput();
    if (this.selector) {
      try { this.selector.value = modeFrom(localStorage.getItem(preferenceKey)); }
      catch { this.selector.value = 'Classic'; }
      this.selector.addEventListener('change', this.changeGraphics);
    }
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
      const { alpha } = this.clock.advance(dt, (step) => this.content.update(step, this.input.sample()));
      this.content.render(alpha, dt);
      const m=this.content.movement;
      const stage=this.content.gates.stage;
      const name=stage==='sealed'?(Math.hypot(m.position.x,m.position.z-123)<14?'North Gate · G to preview the unlock':placeName(m.position.x,m.position.z)):
        stage==='rising'?'The North Gate rises…':stage==='open'?'Walk north through the amber gate':
        stage==='arena'?'Hollow King arena · G to simulate victory':stage==='leaving'?'The return gate rises…':
        stage==='exit'?'Walk north through the turquoise gate':'Realm complete · Preview ends here · R to reset';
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
      if(this.dash) this.dash.textContent = m.cooldown>0 ? m.cooldown.toFixed(1)+'s' : 'Ready';
    } catch (error) {
      this.dispose();
      this.hooks.error(error instanceof Error ? error.message : 'Rendering failed.');
    }
  };

  private readonly view = (event: KeyboardEvent): void => {
    if(event.target===this.selector)return;
    if(event.code==='KeyG' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey)this.content.preview();
    if(event.code==='KeyH' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) this.content.toggleSwarm();
    if(event.code==='KeyJ' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) this.content.fullHorde();
    if(event.code==='KeyC' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) this.content.toggleView();
  };

  private readonly resize = (): void => {
    if (this.lifecycle.state === 'disposed') return;
    const canvas = this.engine.getRenderingCanvas();
    if (!canvas) return;
    const mode = modeFrom(this.selector?.value ?? null);
    this.setPass(mode);
    this.content.setVisualMode(mode,this.reduced.matches);
    const size = renderSize(canvas.clientWidth, canvas.clientHeight, mode);
    this.engine.setSize(size.width, size.height);
    canvas.style.imageRendering = mode === 'Smooth' ? 'auto' : 'pixelated';
  };

  private readonly changeGraphics = (): void => {
    this.resize();
    try { localStorage.setItem(preferenceKey, modeFrom(this.selector?.value ?? null)); }
    catch { /* Rendering still works with browser storage disabled. */ }
    this.engine.getRenderingCanvas()?.focus({preventScroll:true});
  };

  private readonly visibility = (): void => {
    if (document.hidden) this.pause();
    else this.start();
  };

  private readonly pagehide = (event: PageTransitionEvent): void => {
    if (event.persisted) this.pause();
    else this.dispose();
  };

  start(): void {
    if (document.hidden || !this.lifecycle.start()) return;
    this.lastFrame = null;
    this.clock.reset();
    this.resize();
    this.engine.runRenderLoop(this.frame);
    this.hooks.status('Eldergrove · Ironclad');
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
    window.removeEventListener('pagehide', this.pagehide);
    window.removeEventListener('pageshow', this.visibility);
    this.clock.reset();
    this.selector?.removeEventListener('change', this.changeGraphics);
    this.input.dispose();
    this.content.scene.dispose();
    this.engine.dispose();
  }
}
