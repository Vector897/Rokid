import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSpeaker, spokenText, defaultEngine } from '../agent/lib/speech.js';

function fakeEngine() {
  const said = [];
  return { said, speak: (t) => said.push(t) };
}

test('sayOnce speaks each key only once', () => {
  const e = fakeEngine();
  const s = createSpeaker(e);
  assert.equal(s.sayOnce('triage:safe', 'A'), true);
  assert.equal(s.sayOnce('triage:safe', 'A'), false);
  assert.equal(s.sayOnce('triage:check', 'B'), true);
  assert.deepEqual(e.said, ['A', 'B']);
});

test('repeat speaks the last text again', () => {
  const e = fakeEngine();
  const s = createSpeaker(e);
  s.sayOnce('k', '再说一遍');
  s.repeat();
  assert.deepEqual(e.said, ['再说一遍', '再说一遍']);
});

test('disabled speaker and missing engine stay silent', () => {
  const e = fakeEngine();
  const s = createSpeaker(e);
  s.setEnabled(false);
  assert.equal(s.sayOnce('k', 'x'), false);
  assert.deepEqual(e.said, []);
  const none = createSpeaker(null);
  assert.equal(none.available, false);
  assert.equal(none.sayOnce('k', 'x'), false);
});

test('engine errors do not throw', () => {
  const s = createSpeaker({ speak() { throw new Error('no service'); } });
  assert.equal(s.sayOnce('k', 'x'), false);
});

test('questions tell the listener how to answer', () => {
  assert.match(spokenText({ type: 'question', text: '有反应吗？' }), /是或否/);
  assert.equal(spokenText({ type: 'info', text: '拨打 120' }), '拨打 120');
});

test('default engine is absent outside the glasses runtime', () => {
  assert.equal(defaultEngine(), null);
});
