import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  startFlow,
  viewOf,
  reduceKey,
  chooseOption,
  timerDone,
  formatSeconds,
  progressText,
} from '../agent/lib/flow-view.js';
import { validateFlow } from '../agent/lib/flow-engine.js';
import { FLOWS, getFlow, routeFor } from '../agent/flows/index.js';

const flow = {
  id: 'v',
  title: '测试',
  source: 'test',
  reviewed: false,
  start: 'a',
  steps: {
    a: { type: 'info', text: 'A', next: 'q' },
    q: { type: 'question', text: 'Q?', yes: 'cool', no: 'go' },
    cool: { type: 'timer', text: '冲水', seconds: 1200, next: 'done' },
    go: { type: 'link', text: '去', flow: 'cpr', next: 'done' },
    done: { type: 'end', text: '结束' },
  },
};

test('formatSeconds pads and clamps', () => {
  assert.equal(formatSeconds(1200), '20:00');
  assert.equal(formatSeconds(65), '1:05');
  assert.equal(formatSeconds(-3), '0:00');
});

test('view of an info step has no options', () => {
  const { state, ui } = startFlow(flow, 0);
  const v = viewOf(flow, state, ui);
  assert.equal(v.text, 'A');
  assert.equal(v.options.length, 0);
  assert.equal(v.canGoBack, false);
});

test('Enter advances; question shows yes/no with focus', () => {
  let { state, ui } = startFlow(flow, 0);
  ({ state, ui } = reduceKey(flow, state, ui, 'Enter', 1));
  const v = viewOf(flow, state, ui);
  assert.deepEqual(v.options.map((o) => [o.label, o.focused]), [['是', true], ['否', false]]);
});

test('arrow keys toggle focus; Enter answers the focused option', () => {
  let { state, ui } = startFlow(flow, 0);
  ({ state, ui } = reduceKey(flow, state, ui, 'Enter', 1));
  ({ state, ui } = reduceKey(flow, state, ui, 'ArrowDown', 2));
  assert.equal(ui.focus, 1);
  const r = reduceKey(flow, state, ui, 'Enter', 3);
  assert.equal(r.state.current, 'go');
  assert.equal(r.handled, true);
});

test('entering a timer step asks the page to start counting', () => {
  let { state, ui } = startFlow(flow, 0);
  ({ state, ui } = reduceKey(flow, state, ui, 'Enter', 1));
  const r = reduceKey(flow, state, ui, 'Enter', 2);
  assert.equal(r.state.current, 'cool');
  assert.deepEqual(r.effect, { type: 'timer', seconds: 1200 });
  const done = timerDone(flow, r.state, 3);
  assert.equal(done.state.current, 'done');
});

test('Enter on a link step requests navigation and advances', () => {
  let { state, ui } = startFlow(flow, 0);
  ({ state, ui } = reduceKey(flow, state, ui, 'Enter', 1));
  ({ state, ui } = chooseOption(flow, state, 1, 2));
  const r = reduceKey(flow, state, ui, 'Enter', 3);
  assert.deepEqual(r.effect, { type: 'link', flow: 'cpr' });
  assert.equal(r.state.current, 'done');
});

test('Enter on the end step exits', () => {
  let { state, ui } = startFlow(flow, 0);
  ({ state, ui } = reduceKey(flow, state, ui, 'Enter', 1));
  ({ state, ui } = chooseOption(flow, state, 0, 2));
  ({ state, ui } = timerDone(flow, state, 3));
  assert.deepEqual(reduceKey(flow, state, ui, 'Enter', 4).effect, { type: 'exit' });
});

test('Backspace goes back, or lets the host exit at the first step', () => {
  const start = startFlow(flow, 0);
  const atStart = reduceKey(flow, start.state, start.ui, 'Backspace', 1);
  assert.equal(atStart.handled, false);
  assert.deepEqual(atStart.effect, { type: 'exit' });
  const moved = reduceKey(flow, start.state, start.ui, 'Enter', 1);
  const backed = reduceKey(flow, moved.state, moved.ui, 'Backspace', 2);
  assert.equal(backed.handled, true);
  assert.equal(backed.state.current, 'a');
});

test('unrelated keys are not handled', () => {
  const { state, ui } = startFlow(flow, 0);
  assert.equal(reduceKey(flow, state, ui, 'ArrowUp', 1).handled, false);
});

test('every registered flow is valid and routable', () => {
  for (const [id, f] of Object.entries(FLOWS)) {
    assert.deepEqual(validateFlow(f), [], `flow ${id}`);
    assert.equal(getFlow(id), f);
    assert.ok(routeFor(id));
  }
  assert.equal(routeFor('nope'), null);
});

test('triage starts with scene safety and reaches CPR when not breathing', () => {
  const triage = getFlow('triage');
  let { state, ui } = startFlow(triage, 0);
  ({ state, ui } = reduceKey(triage, state, ui, 'Enter', 1)); // safe -> check
  ({ state, ui } = chooseOption(triage, state, 1, 2)); // no response -> call
  ({ state, ui } = reduceKey(triage, state, ui, 'Enter', 3)); // call -> breathing
  ({ state, ui } = chooseOption(triage, state, 1, 4)); // not breathing -> cpr link
  const r = reduceKey(triage, state, ui, 'Enter', 5);
  assert.deepEqual(r.effect, { type: 'link', flow: 'cpr' });
});

test('CPR opens its dedicated metronome page', () => {
  assert.equal(routeFor('cpr'), '/pages/cpr/index');
});

test('AED flow warns not to touch during analysis and returns to CPR either way', () => {
  const aed = getFlow('aed');
  assert.ok(aed, 'aed registered');
  assert.match(aed.steps.analyze.text, /别碰/);
  assert.equal(aed.steps['cpr-after-shock'].flow, 'cpr');
  assert.equal(aed.steps['cpr-no-shock'].flow, 'cpr');
});

test('progress shows the step number and the shortest remaining count', () => {
  const { state, ui } = startFlow(flow, 0);
  assert.equal(viewOf(flow, state, ui).progress, '第 1 步 · 还剩约 3 步');
  assert.equal(progressText(4, 0), '第 4 步 · 最后一步');
});
