import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { GUIDES, guideOf, matchGuide, matchIntent } from '../agent/lib/guides.js';
import { FLOWS } from '../agent/flows/index.js';

const asset = (src) => new URL(`../agent${src}`, import.meta.url);

test('every guide has an SVG file', () => {
  for (const id of Object.keys(GUIDES)) assert.ok(existsSync(asset(guideOf(id).src)), id);
});

test('flow steps only reference known guides and existing Lottie files', () => {
  for (const flow of Object.values(FLOWS)) {
    for (const [key, step] of Object.entries(flow.steps)) {
      if (step.image) assert.ok(guideOf(step.image), `${flow.id}.${key}`);
      if (step.lottie) assert.ok(existsSync(asset(step.lottie)), `${flow.id}.${key}`);
    }
  }
});

test('assistant captions map to the right diagram', () => {
  assert.equal(matchGuide('双手掌根叠放在胸口正中，用力按压'), 'cpr-hands');
  assert.equal(matchGuide('把电极片贴在右胸上方'), 'aed-pads');
  assert.equal(matchGuide('用海姆立克法，拳头放在肚脐上方'), 'heimlich-fist');
  assert.equal(matchGuide('马上用凉水冲 20 分钟'), 'cool-water');
  assert.equal(matchGuide('今天天气不错'), null);
});

test('user captions map to contact intents', () => {
  assert.equal(matchIntent('帮我通知家人'), 'send-report');
  assert.equal(matchIntent('打给家人。'), 'call-family');
  assert.equal(matchIntent('继续按压吗'), null);
});

test('animated guides and popup icons have Lottie files', async () => {
  const { ANIMATED, POPUP_ICONS } = await import('../agent/lib/guides.js');
  for (const id of ANIMATED) assert.ok(existsSync(asset(guideOf(id).lottie)), id);
  for (const src of Object.values(POPUP_ICONS)) assert.ok(existsSync(asset(src)), src);
});
