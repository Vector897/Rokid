import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNotifier } from '../agent/lib/notify.js';

function fakeClock() {
  const tasks = [];
  return {
    schedule: (fn, ms) => tasks.push({ fn, ms }) - 1,
    cancel: () => {},
    runNext() {
      const task = tasks.shift();
      task.fn();
    },
  };
}

test('report demo goes from sending to delivered and is labelled as a demo', () => {
  const shown = [];
  const clock = fakeClock();
  const n = createNotifier((p) => shown.push(p), clock.schedule, clock.cancel);
  n.sendReport({ records: 6, photos: 1, address: '深圳市南山区' });
  assert.equal(shown[0].state, 'sending');
  assert.equal(shown[0].demo, true);
  clock.runNext();
  assert.equal(shown[1].state, 'done');
  assert.ok(shown[1].lines.join('').includes('急救记录 6 条'));
  clock.runNext();
  assert.equal(shown[2], null);
});
