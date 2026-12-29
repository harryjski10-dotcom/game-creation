import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FixedStepClock } from '../src/core/fixed-step.ts';
import { RuntimeLifecycle } from '../src/core/lifecycle.ts';

test('fixed steps match elapsed time across different frame sizes', () => {
  const a = new FixedStepClock();
  const b = new FixedStepClock();
  let aSteps = 0, bSteps = 0;
  for (let i = 0; i < 60; i++) a.advance(1 / 60, dt => { assert.equal(dt, 1 / 60); aSteps++; });
  for (let i = 0; i < 30; i++) b.advance(1 / 30, () => bSteps++);
  assert.equal(aSteps, 60);
  assert.equal(bSteps, 60);
});

test('accumulates fractional steps and reset clears hidden elapsed time', () => {
  const clock = new FixedStepClock();
  assert.equal(clock.advance(1 / 120, () => assert.fail()).steps, 0);
  assert.equal(clock.advance(1 / 120, () => {}).steps, 1);
  clock.advance(1 / 120, () => assert.fail());
  clock.reset();
  assert.equal(clock.advance(1 / 120, () => assert.fail()).steps, 0);
});

test('large frame is bounded and reports dropped time', () => {
  const clock = new FixedStepClock();
  let calls = 0;
  const result = clock.advance(10, () => calls++);
  assert.equal(calls, 5);
  assert.ok(result.droppedSeconds > 9.8);
  assert.ok(result.alpha >= 0 && result.alpha <= 1);
});

test('invalid elapsed values are harmless; configuration is validated', () => {
  const clock = new FixedStepClock();
  for (const value of [NaN, Infinity, -1]) {
    assert.equal(clock.advance(value, () => assert.fail()).steps, 0);
  }
  assert.throws(() => new FixedStepClock(0), RangeError);
  assert.throws(() => new FixedStepClock(1 / 60, 0), RangeError);
});

test('lifecycle guards duplicate starts, pauses and disposal', () => {
  const life = new RuntimeLifecycle();
  assert.equal(life.state, 'idle');
  assert.equal(life.pause(), false);
  assert.equal(life.start(), true);
  assert.equal(life.start(), false);
  assert.equal(life.pause(), true);
  assert.equal(life.pause(), false);
  assert.equal(life.start(), true);
  assert.equal(life.dispose(), true);
  assert.equal(life.dispose(), false);
  assert.equal(life.start(), false);
  assert.equal(life.state, 'disposed');
});
