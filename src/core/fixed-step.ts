/**
 * Fixed simulation update clock with bounded catch-up. Call reset() after a
 * pause to discard elapsed hidden time. Time inputs and steps are seconds.
 */
export type StepResult = {
  steps: number;
  alpha: number;
  droppedSeconds: number;
};

export class FixedStepClock {
  private accumulator = 0;
  readonly stepSeconds: number;
  readonly maxSteps: number;
  readonly maxFrameSeconds: number;

  constructor(stepSeconds = 1 / 60, maxSteps = 5, maxFrameSeconds = 0.25) {
    if (!Number.isFinite(stepSeconds) || stepSeconds <= 0) throw new RangeError('Invalid fixed step');
    if (!Number.isInteger(maxSteps) || maxSteps < 1) throw new RangeError('Invalid step limit');
    if (!Number.isFinite(maxFrameSeconds) || maxFrameSeconds < stepSeconds) throw new RangeError('Invalid frame limit');
    this.stepSeconds = stepSeconds;
    this.maxSteps = maxSteps;
    this.maxFrameSeconds = maxFrameSeconds;
  }

  advance(elapsedSeconds: number, update: (dt: number) => void): StepResult {
    const elapsed = Number.isFinite(elapsedSeconds) ? Math.max(0, elapsedSeconds) : 0;
    const accepted = Math.min(elapsed, this.maxFrameSeconds);
    let droppedSeconds = elapsed - accepted;
    this.accumulator += accepted;
    let steps = 0;
    // Small epsilon prevents floating-point error from delaying exact multiples.
    const epsilon = this.stepSeconds * 1e-9;
    while (this.accumulator + epsilon >= this.stepSeconds && steps < this.maxSteps) {
      this.accumulator = Math.max(0, this.accumulator - this.stepSeconds);
      update(this.stepSeconds);
      steps++;
    }
    if (this.accumulator >= this.stepSeconds) {
      const dropped = Math.floor(this.accumulator / this.stepSeconds) * this.stepSeconds;
      this.accumulator -= dropped;
      droppedSeconds += dropped;
    }
    return { steps, alpha: Math.min(1, this.accumulator / this.stepSeconds), droppedSeconds };
  }

  reset(): void {
    this.accumulator = 0;
  }
}
