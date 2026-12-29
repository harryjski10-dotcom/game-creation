import { Engine } from '@babylonjs/core/Engines/engine';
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
  private lastFrame: number | null = null;
  private readonly input: KeyboardInput;
  private readonly speed = document.querySelector<HTMLElement>('#speed');
  private readonly dash = document.querySelector<HTMLElement>('#dash-status');

  constructor(canvas: HTMLCanvasElement, hooks: Hooks) {
    this.hooks = hooks;
    if (!Engine.isSupported()) throw new Error('WebGL is unavailable on this browser or device.');
    const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true });
    this.engine = engine;
    try {
      this.content = createMovementScene(engine);
    } catch (error) {
      engine.dispose();
      throw error;
    }
    this.input = new KeyboardInput();
    window.addEventListener('keydown', this.view);
    window.addEventListener('resize', this.resize);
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
      if(this.speed) this.speed.textContent = Math.hypot(m.velocity.x,m.velocity.z).toFixed(1)+' m/s';
      if(this.dash) this.dash.textContent = m.cooldown>0 ? m.cooldown.toFixed(1)+'s' : 'Ready';
    } catch (error) {
      this.dispose();
      this.hooks.error(error instanceof Error ? error.message : 'Rendering failed.');
    }
  };

  private readonly view = (event: KeyboardEvent): void => {
    if(event.code==='KeyC' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) this.content.toggleView();
  };

  private readonly resize = (): void => {
    if (this.lifecycle.state !== 'disposed') this.engine.resize();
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
    this.hooks.status('Movement course · Ironclad test');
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
    document.removeEventListener('visibilitychange', this.visibility);
    window.removeEventListener('pagehide', this.pagehide);
    window.removeEventListener('pageshow', this.visibility);
    this.clock.reset();
    this.input.dispose();
    this.content.scene.dispose();
    this.engine.dispose();
  }
}
