import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, GROUP_LABELS, availableItems, moveFocus, visibleWindow } from '../agent/lib/menu.js';
import { routeFor } from '../agent/flows/index.js';

test('catalog ids are unique and groups are labelled', () => {
  const ids = CATALOG.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of CATALOG) assert.ok(GROUP_LABELS[c.group], c.id);
});

test('catalog covers every planned emergency and skill topic', () => {
  const ids = new Set(CATALOG.map((c) => c.id));
  for (const id of ['triage', 'cpr', 'aed', 'choking', 'stroke', 'bleeding', 'burn', 'recovery',
    'extinguisher', 'gas-leak', 'fire-escape', 'earthquake', 'jump-start', 'spare-tire']) {
    assert.ok(ids.has(id), id);
  }
});

test('only routable items are shown, triage first', () => {
  const items = availableItems(CATALOG, routeFor);
  assert.ok(items.length >= 1);
  assert.equal(items[0].id, 'triage');
  for (const item of items) assert.ok(item.url);
  const fake = availableItems(CATALOG, (id) => (id === 'aed' ? '/x' : null));
  assert.deepEqual(fake.map((i) => i.id), ['aed']);
});

test('focus wraps around', () => {
  assert.equal(moveFocus(0, -1, 3), 2);
  assert.equal(moveFocus(2, 1, 3), 0);
  assert.equal(moveFocus(1, 1, 3), 2);
  assert.equal(moveFocus(0, 1, 0), 0);
});

test('visible window pages around the focus', () => {
  const items = Array.from({ length: 10 }, (_, i) => ({ id: String(i) }));
  const first = visibleWindow(items, 2, 4);
  assert.equal(first.start, 0);
  assert.deepEqual(first.rows.map((r) => r.focused), [false, false, true, false]);
  const second = visibleWindow(items, 5, 4);
  assert.equal(second.start, 4);
  assert.deepEqual(second.rows.map((r) => r.index), [4, 5, 6, 7]);
  const last = visibleWindow(items, 9, 4);
  assert.deepEqual(last.rows.map((r) => r.index), [8, 9]);
});
