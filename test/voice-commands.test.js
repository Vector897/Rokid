import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, createListener, defaultRecognizerFactory } from '../agent/lib/voice-commands.js';

test('short commands are recognised', () => {
  assert.equal(parseCommand('下一步'), 'next');
  assert.equal(parseCommand('好了。'), 'next');
  assert.equal(parseCommand('是'), 'yes');
  assert.equal(parseCommand('有'), 'yes');
  assert.equal(parseCommand('没有'), 'no');
  assert.equal(parseCommand('不是'), 'no');
  assert.equal(parseCommand('返回'), 'back');
  assert.equal(parseCommand('再说一遍'), 'repeat');
  assert.equal(parseCommand('没听清'), 'repeat');
});

test('long sentences and the spoken prompt itself are ignored', () => {
  assert.equal(parseCommand('请回答是或否'), null);
  assert.equal(parseCommand('拍打双肩大声呼喊他有反应吗'), null);
  assert.equal(parseCommand(''), null);
  assert.equal(parseCommand(null), null);
  assert.equal(parseCommand('是或否'), null);
});

function fakeRecognizers() {
  const made = [];
  const factory = () => {
    const r = {
      started: 0,
      aborted: 0,
      start() { this.started += 1; },
      abort() { this.aborted += 1; },
    };
    made.push(r);
    return r;
  };
  return { made, factory };
}

test('listener delivers parsed commands and restarts after each result', () => {
  const { made, factory } = fakeRecognizers();
  const queue = [];
  const listener = createListener(factory, (fn) => queue.push(fn));
  const got = [];
  listener.start((cmd) => got.push(cmd));
  assert.equal(made.length, 1);
  made[0].onresult({ resultIndex: 0, results: [[{ transcript: '没有' }]] });
  made[0].onend();
  assert.deepEqual(got, ['no']);
  queue.shift()();
  assert.equal(made.length, 2);
  assert.equal(made[1].started, 1);
});

test('permission errors disable the listener', () => {
  const { made, factory } = fakeRecognizers();
  const queue = [];
  const listener = createListener(factory, (fn) => queue.push(fn));
  listener.start(() => {});
  made[0].onerror({ error: 'not-allowed' });
  made[0].onend();
  assert.equal(listener.available, false);
  assert.equal(queue.length, 0);
});

test('stop aborts the session and prevents restarts', () => {
  const { made, factory } = fakeRecognizers();
  const queue = [];
  const listener = createListener(factory, (fn) => queue.push(fn));
  listener.start(() => {});
  listener.stop();
  assert.equal(made[0].aborted, 1);
  assert.equal(queue.length, 0);
});

test('no recogniser in Node means unavailable', () => {
  assert.equal(defaultRecognizerFactory(), null);
  assert.equal(createListener(null).available, false);
});

test('contact and ask commands are recognised', () => {
  assert.equal(parseCommand('通知家人'), 'notify');
  assert.equal(parseCommand('打给家人'), 'callFamily');
  assert.equal(parseCommand('提问'), 'ask');
});
