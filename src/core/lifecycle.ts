export type RuntimeState = 'idle' | 'running' | 'paused' | 'disposed';

/** State controller holds no browser or rendering dependencies. */
export class RuntimeLifecycle {
  private current: RuntimeState = 'idle';
  get state(): RuntimeState { return this.current; }

  start(): boolean {
    if (this.current === 'running' || this.current === 'disposed') return false;
    this.current = 'running';
    return true;
  }

  pause(): boolean {
    if (this.current !== 'running') return false;
    this.current = 'paused';
    return true;
  }

  dispose(): boolean {
    if (this.current === 'disposed') return false;
    this.current = 'disposed';
    return true;
  }
}
