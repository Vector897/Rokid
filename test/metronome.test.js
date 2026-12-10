import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RATE_PER_MIN,
  BEAT_MS,
  BREATH_PAUSE_MS,
  createCpr,
  advance,
  resumeNow,
  msUntilNext,
  counters,
} from '../agent/lib/metronome.js';

test('rate stays within the 100-120 per minute guideline range', () => {
  assert.ok(RATE_PER_MIN >= 100 && RATE_PER_MIN <= 120);
});

test('hands-only gives one beat immediately and ~110 per minute', () => {
  let s = createCpr('hands-only', 0);
  let r = advance(s, 0);
  assert.deepEqual(r.events, ['beat']);
  r = advance(r.state, 60000);
  const beats = r.events.filter((e) => e === 'beat').length + 1;
  assert.ok(beats >= 110 && beats <= 111, `beats=${beats}`);
  assert.equal(r.state.phase, 'compress');
});

test('advancing in small steps matches advancing in one jump (no drift)', () => {
  let step = createCpr('hands-only', 0);
  for (let t = 0; t <= 30000; t += 17) step = advance(step, t).state;
  const jump = advance(createCpr('hands-only', 0), 30000).state;
  assert.equal(step.totalCompressions, jump.totalCompressions);
});

test('30:2 pauses for breaths after 30 compressions, then resumes', () => {
  const s = createCpr('30:2', 0);
  const lastBeat = 29 * BEAT_MS;
  let r = advance(s, lastBeat);
  assert.equal(r.state.totalCompressions, 30);
  assert.equal(r.events.filter((e) => e === 'beat').length, 30);
  assert.ok(r.events.includes('breaths'));
  assert.equal(r.state.phase, 'breaths');
  r = advance(r.state, lastBeat + BEAT_MS + BREATH_PAUSE_MS - 1);
  assert.equal(r.state.phase, 'breaths');
  r = advance(r.state, lastBeat + BEAT_MS + BREATH_PAUSE_MS);
  assert.deepEqual(r.events.slice(0, 2), ['resume', 'beat']);
  assert.equal(r.state.cycles, 1);
});

test('resumeNow skips the rest of the breath pause', () => {
  let r = advance(createCpr('30:2', 0), 29 * BEAT_MS);
  const resumed = resumeNow(r.state, 20000);
  assert.equal(resumed.phase, 'compress');
  r = advance(resumed, 20000);
  assert.deepEqual(r.events, ['beat']);
});

test('switch prompt fires every two minutes, once each', () => {
  let r = advance(createCpr('hands-only', 0), 119999);
  assert.ok(!r.events.includes('switch'));
  r = advance(r.state, 120000);
  assert.ok(r.events.includes('switch'));
  r = advance(r.state, 120500);
  assert.ok(!r.events.includes('switch'));
  r = advance(r.state, 240000);
  assert.ok(r.events.includes('switch'));
});

test('msUntilNext points at the next beat', () => {
  const r = advance(createCpr('hands-only', 0), 0);
  const wait = msUntilNext(r.state, 0);
  assert.ok(Math.abs(wait - BEAT_MS) < 1);
});

test('counters report elapsed time and breath countdown', () => {
  const r = advance(createCpr('30:2', 0), 29 * BEAT_MS + 1000);
  const c = counters(r.state, 29 * BEAT_MS + 1000);
  assert.equal(c.total, 30);
  assert.ok(c.breathSecondsLeft > 0 && c.breathSecondsLeft <= 10);
  assert.equal(c.elapsedSeconds, Math.floor((29 * BEAT_MS + 1000) / 1000));
});

test('unknown mode is rejected', () => {
  assert.throws(() => createCpr('fast', 0), /unknown CPR mode/);
});
