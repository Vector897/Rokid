import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGestureGate, createTiltDetector, createRhythmEstimator, rhythmAdvice } from '../agent/lib/head.js';

test('gesture gate accepts confident nods once per cooldown', () => {
  const gate = createGestureGate({ minConfidence: 0.5, cooldownMs: 1000 });
  assert.equal(gate.accept({ gesture: 'nod', confidence: 0.9 }, 0), 'nod');
  assert.equal(gate.accept({ gesture: 'shake', confidence: 0.9 }, 500), null);
  assert.equal(gate.accept({ gesture: 'shake', confidence: 0.9 }, 1600), 'shake');
  assert.equal(gate.accept({ gesture: 'nod', confidence: 0.2 }, 5000), null);
  assert.equal(gate.accept({ gesture: null }, 9000), null);
});

test('tilt detector switches to down when the head bows and back when it rises', () => {
  const tilt = createTiltDetector({ alpha: 1, warmup: 1 });
  tilt.feed(0, 9.8, 0);
  assert.equal(tilt.mode, 'up');
  // 低头约 40 度
  const down = tilt.feed(0, 9.8 * Math.cos(0.7), 9.8 * Math.sin(0.7));
  assert.equal(down.mode, 'down');
  assert.equal(down.changed, true);
  const up = tilt.feed(0, 9.8, 0.5);
  assert.equal(up.mode, 'up');
});

test('rhythm estimator reports about 110 per minute for a 110 bpm bob', () => {
  const est = createRhythmEstimator({ minAmplitude: 0.1 });
  let rate = null;
  for (let t = 0; t <= 8000; t += 33) {
    const bob = 1.5 * Math.sin((2 * Math.PI * 110 * t) / 60000);
    rate = est.feed(0, 9.8 + bob, 0, t);
  }
  assert.ok(rate >= 100 && rate <= 120, `rate ${rate}`);
  assert.equal(rhythmAdvice(rate), 'ok');
  assert.equal(rhythmAdvice(80), 'slow');
  assert.equal(rhythmAdvice(140), 'fast');
});

test('rhythm estimator stays silent when the head is still', () => {
  const est = createRhythmEstimator();
  let rate = 0;
  for (let t = 0; t <= 8000; t += 33) rate = est.feed(0, 9.8, 0, t);
  assert.equal(rate, null);
});
