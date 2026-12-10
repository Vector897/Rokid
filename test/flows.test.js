import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLOWS, routeFor } from '../agent/flows/index.js';
import { validateFlow, createSession, currentStep, next, answer } from '../agent/lib/flow-engine.js';

const flows = Object.values(FLOWS);

test('every flow is valid, cites a source and is marked unreviewed', () => {
  for (const flow of flows) {
    assert.deepEqual(validateFlow(flow), [], flow.id);
    assert.ok(flow.source.length > 10, `${flow.id} source`);
    assert.equal(flow.reviewed, false, `${flow.id} must stay unreviewed until a professional signs off`);
  }
});

test('every cross-flow link opens an existing page', () => {
  for (const flow of flows) {
    for (const [id, step] of Object.entries(flow.steps)) {
      if (step.type === 'link') assert.ok(routeFor(step.flow), `${flow.id}.${id} -> ${step.flow}`);
    }
  }
});

test('step texts fit on the glasses screen', () => {
  for (const flow of flows) {
    for (const [id, step] of Object.entries(flow.steps)) {
      assert.ok(step.text.length <= 60, `${flow.id}.${id} is ${step.text.length} chars`);
    }
  }
});

test('every flow can reach an end from its start', () => {
  for (const flow of flows) {
    // 总选"是"或总选"否"都应在有限步内结束；气道异物在"没排出、没倒下"时会有意循环冲击，除外。
    for (const choice of [true, false]) {
      let s = createSession(flow, 0);
      for (let i = 0; i < 50 && !s.ended; i++) {
        const step = currentStep(flow, s);
        s = step.type === 'question' ? answer(flow, s, choice, i) : next(flow, s, i);
      }
      const loopsByDesign = flow.id === 'choking' && choice === false;
      assert.ok(s.ended || loopsByDesign, `${flow.id} with always-${choice}`);
    }
  }
});

test('choking has a separate infant branch', () => {
  const steps = FLOWS.choking.steps;
  assert.equal(steps.infant.yes, 'infant-back');
  assert.match(steps['infant-back'].text, /拍背/);
});

test('burn cooling runs for 20 minutes', () => {
  assert.equal(FLOWS.burn.steps.cool.type, 'timer');
  assert.equal(FLOWS.burn.steps.cool.seconds, 1200);
});

test('embedded objects are never removed', () => {
  assert.match(FLOWS.bleeding.steps['keep-object'].text, /不要拔/);
});

test('stroke check follows the 1-2-0 order', () => {
  const s = FLOWS.stroke;
  assert.equal(s.start, 'face');
  assert.equal(s.steps.face.no, 'arm');
  assert.equal(s.steps.arm.no, 'speech');
});

test('every catalog topic is now available', async () => {
  const { CATALOG } = await import('../agent/lib/menu.js');
  for (const item of CATALOG) assert.ok(routeFor(item.id), item.id);
});

test('oil fires are never put out with water', () => {
  assert.match(FLOWS.extinguisher.steps.lid.text, /不要用水/);
});

test('gas leak says not to use switches or phones indoors before leaving', () => {
  const steps = FLOWS['gas-leak'].steps;
  assert.equal(FLOWS['gas-leak'].start, 'no-spark');
  assert.match(steps['no-spark'].text, /不要/);
});

test('jump-start connects positive first and grounds on engine metal', () => {
  const s = FLOWS['jump-start'].steps;
  assert.match(s['red-dead'].text, /正极/);
  assert.match(s['black-dead'].text, /裸露金属/);
});
