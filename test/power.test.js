import { test } from 'node:test';
import assert from 'node:assert/strict';
import { powerPolicy, BANNERS, LOW_BATTERY } from '../agent/lib/power.js';
import { watchDeviceStatus } from '../agent/lib/device-status.js';

test('online with unknown battery keeps everything on', () => {
  const p = powerPolicy({ online: true, level: null });
  assert.equal(p.speechAllowed, true);
  assert.equal(p.listenAllowed, true);
  assert.equal(p.banner, '');
});

test('offline pauses speech and listening but never the steps', () => {
  const p = powerPolicy({ online: false, level: 0.9 });
  assert.equal(p.speechAllowed, false);
  assert.equal(p.listenAllowed, false);
  assert.equal(p.banner, BANNERS.offline);
});

test('low battery stops listening unless charging', () => {
  const low = powerPolicy({ online: true, level: LOW_BATTERY - 0.01, charging: false });
  assert.equal(low.listenAllowed, false);
  assert.equal(low.speechAllowed, true);
  assert.equal(low.banner, BANNERS.low);
  const charging = powerPolicy({ online: true, level: 0.05, charging: true });
  assert.equal(charging.listenAllowed, true);
  assert.equal(powerPolicy({ online: true, level: LOW_BATTERY }).lowBattery, false);
});

test('offline and low battery together show one combined banner', () => {
  assert.equal(powerPolicy({ online: false, level: 0.1 }).banner, BANNERS.both);
});

function fakeTarget() {
  const handlers = {};
  return {
    handlers,
    addEventListener(name, fn) { handlers[name] = fn; },
    removeEventListener(name) { delete handlers[name]; },
  };
}

test('watcher starts online, follows battery and explicit network events, then stops', async () => {
  const battery = { ...fakeTarget(), level: 0.5, charging: false };
  const nav = { onLine: false, getBattery: () => Promise.resolve(battery) };
  const seen = [];
  const w = watchDeviceStatus((s) => seen.push(s), nav);
  assert.deepEqual(seen[0], { online: true, level: null, charging: false }, 'navigator.onLine alone is not trusted');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(seen.at(-1).level, 0.5);
  w.setOnline(false);
  assert.equal(seen.at(-1).online, false);
  const count = seen.length;
  w.setOnline(false);
  assert.equal(seen.length, count, 'no duplicate emit');
  w.setOnline(true);
  assert.equal(seen.at(-1).online, true);
  battery.level = 0.1;
  battery.handlers.levelchange();
  assert.equal(seen.at(-1).level, 0.1);
  w.stop();
  assert.equal(battery.handlers.levelchange, undefined);
});

test('watcher works without navigator support', () => {
  const seen = [];
  const w = watchDeviceStatus((s) => seen.push(s), undefined);
  assert.deepEqual(seen, [{ online: true, level: null, charging: false }]);
  w.setOnline(false);
  assert.equal(seen.at(-1).online, false);
  w.stop();
});
