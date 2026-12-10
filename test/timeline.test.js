import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ENTRIES,
  createTimeline,
  addEntry,
  mergeTimelines,
  shortText,
  formatClock,
  describeAction,
  summaryLines,
  serialize,
  deserialize,
} from '../agent/lib/timeline.js';
import { loadTimeline, saveTimeline } from '../agent/lib/timeline-store.js';
import { getFlow } from '../agent/flows/index.js';

test('entries are appended and capped', () => {
  let tl = createTimeline();
  for (let i = 0; i < MAX_ENTRIES + 5; i++) tl = addEntry(tl, i, `e${i}`);
  assert.equal(tl.entries.length, MAX_ENTRIES);
  assert.equal(tl.entries[0].text, 'e5');
  assert.equal(addEntry(tl, 1, ''), tl);
});

test('merge sorts by time and drops duplicates', () => {
  const a = { entries: [{ at: 1, text: 'a' }, { at: 3, text: 'c' }] };
  const b = { entries: [{ at: 2, text: 'b' }, { at: 3, text: 'c' }] };
  assert.deepEqual(mergeTimelines(a, b).entries.map((e) => e.text), ['a', 'b', 'c']);
});

test('clock and short text formatting', () => {
  const at = Date.UTC(2026, 11, 10, 1, 5, 7);
  assert.equal(formatClock(at), '09:05:07');
  assert.equal(formatClock(Date.UTC(2026, 11, 10, 20, 0, 0)), '04:00:00');
  assert.equal(formatClock(at, 0), '01:05:07');
  assert.equal(shortText('短'), '短');
  assert.ok(shortText('一'.repeat(40)).endsWith('…'));
});

test('flow actions become readable lines', () => {
  const triage = getFlow('triage');
  assert.equal(describeAction(triage, { action: 'start', step: 'safe' }), '开始：有人倒地');
  assert.match(describeAction(triage, { action: 'no', step: 'breathing' }), /→ 否$/);
  assert.match(describeAction(triage, { action: 'next', step: 'cpr' }), /^转入：/);
  assert.match(describeAction(triage, { action: 'next', step: 'call' }), /^完成：/);
  assert.equal(describeAction(triage, { action: 'back', step: 'call' }), null);
});

test('summary reports start time, elapsed minutes and lines', () => {
  const start = Date.UTC(2026, 11, 10, 6, 2, 0);
  let tl = addEntry(createTimeline(), start, '开始：有人倒地');
  tl = addEntry(tl, start + 60000, '开始胸外按压（只按压）');
  const s = summaryLines(tl, start + 5 * 60000);
  assert.match(s.header, /14:02:00/);
  assert.match(s.header, /已过 5 分钟/);
  assert.equal(s.lines[1], '14:03:00  开始胸外按压（只按压）');
  assert.equal(summaryLines(createTimeline(), 0).lines.length, 0);
});

test('serialize round-trips and bad data yields an empty timeline', () => {
  const tl = addEntry(createTimeline(), 5, 'x');
  assert.deepEqual(deserialize(serialize(tl)), tl);
  assert.deepEqual(deserialize('not json'), createTimeline());
  assert.deepEqual(deserialize('{"entries":[{"at":"bad"}]}'), createTimeline());
});

test('store falls back quietly when storage is unavailable', async () => {
  assert.deepEqual(await loadTimeline(), createTimeline());
  assert.equal(await saveTimeline(createTimeline()), false);
});
