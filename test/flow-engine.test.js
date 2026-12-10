import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateFlow,
  createSession,
  currentStep,
  next,
  answer,
  back,
  stepsToEnd,
} from '../agent/lib/flow-engine.js';

const sample = {
  id: 'sample',
  title: '示例',
  source: 'test',
  reviewed: false,
  start: 'call',
  steps: {
    call: { type: 'info', text: '拨打 120', next: 'responsive' },
    responsive: { type: 'question', text: '有反应吗', yes: 'recovery', no: 'cool' },
    cool: { type: 'timer', text: '冷水冲 20 分钟', seconds: 1200, next: 'cpr' },
    cpr: { type: 'link', text: '开始心肺复苏', flow: 'cpr', next: 'done' },
    recovery: { type: 'info', text: '侧卧', next: null },
    done: { type: 'end', text: '等待急救人员' },
  },
};

test('valid flow has no errors', () => {
  assert.deepEqual(validateFlow(sample), []);
});

test('validation reports missing targets, bad types and unreachable steps', () => {
  const broken = {
    ...sample,
    steps: {
      ...sample.steps,
      responsive: { type: 'question', text: 'x', yes: 'nowhere', no: 'cool' },
      orphan: { type: 'info', text: 'x', next: null },
      weird: { type: 'dance', text: 'x' },
    },
  };
  const errors = validateFlow(broken);
  assert.ok(errors.some((e) => e.includes('missing step "nowhere"')));
  assert.ok(errors.some((e) => e.includes('"orphan" is unreachable')));
  assert.ok(errors.some((e) => e.includes('unknown type "dance"')));
});

test('validation requires source and reviewed flag', () => {
  const { source, reviewed, ...rest } = sample;
  const errors = validateFlow(rest);
  assert.ok(errors.includes('missing source'));
  assert.ok(errors.includes('reviewed must be boolean'));
});

test('createSession rejects invalid flows', () => {
  assert.throws(() => createSession({ ...sample, start: 'missing' }), /invalid flow/);
});

test('next follows info steps and logs time', () => {
  let s = createSession(sample, 1000);
  assert.equal(currentStep(sample, s).text, '拨打 120');
  s = next(sample, s, 2000);
  assert.equal(s.current, 'responsive');
  assert.deepEqual(s.history, ['call']);
  assert.deepEqual(s.log.at(-1), { at: 2000, step: 'call', action: 'next' });
});

test('answer branches on yes and no', () => {
  const asked = next(sample, createSession(sample, 0), 1);
  assert.equal(answer(sample, asked, true, 2).current, 'recovery');
  assert.equal(answer(sample, asked, false, 2).current, 'cool');
});

test('next on a question throws; answer on an info step throws', () => {
  const s = createSession(sample, 0);
  assert.throws(() => answer(sample, s, true), /not a question/);
  const asked = next(sample, s, 1);
  assert.throws(() => next(sample, asked), /use answer/);
});

test('null next ends the session', () => {
  let s = next(sample, createSession(sample, 0), 1);
  s = answer(sample, s, true, 2);
  s = next(sample, s, 3);
  assert.equal(s.ended, true);
  assert.equal(s.log.at(-1).action, 'end');
  assert.equal(next(sample, s, 4), s);
});

test('reaching an end step marks the session ended', () => {
  let s = next(sample, createSession(sample, 0), 1);
  s = answer(sample, s, false, 2);
  s = next(sample, s, 3);
  assert.equal(currentStep(sample, s).type, 'link');
  s = next(sample, s, 4);
  assert.equal(s.current, 'done');
  assert.equal(s.ended, true);
});

test('back returns to the previous step and does nothing at the start', () => {
  const start = createSession(sample, 0);
  assert.equal(back(sample, start), start);
  let s = next(sample, start, 1);
  s = answer(sample, s, false, 2);
  s = back(sample, s, 3);
  assert.equal(s.current, 'responsive');
  assert.deepEqual(s.history, ['call']);
  assert.equal(s.log.at(-1).action, 'back');
});

test('states are immutable', () => {
  const s = createSession(sample, 0);
  const moved = next(sample, s, 1);
  assert.equal(s.current, 'call');
  assert.notEqual(moved, s);
  assert.throws(() => { s.current = 'x'; });
});

test('stepsToEnd takes the shortest branch and is 0 at the end', () => {
  // call -> responsive -> recovery(next null) : 2 more steps after call
  assert.equal(stepsToEnd(sample, 'call'), 2);
  assert.equal(stepsToEnd(sample, 'responsive'), 1);
  assert.equal(stepsToEnd(sample, 'recovery'), 0);
  assert.equal(stepsToEnd(sample, 'done'), 0);
  assert.equal(stepsToEnd(sample, 'cool'), 2);
});
