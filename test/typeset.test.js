import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wrapLines, charWidth, NO_BREAK_BEFORE, NO_BREAK_AFTER, STEP_TEXT, CPR_TEXT } from '../agent/lib/typeset.js';
import { FLOWS } from '../agent/flows/index.js';
import { STRINGS } from '../agent/lib/strings.zh-CN.js';

const width = (s) => [...s].reduce((sum, ch) => sum + charWidth(ch), 0);

function checkLines(text, layout, label) {
  const lines = wrapLines(text, layout);
  assert.equal(lines.join('').replace(/\s/g, ''), text.replace(/\s/g, ''), `${label}: text preserved`);
  const capacity = layout.widthPx / layout.fontPx;
  lines.forEach((line, i) => {
    assert.ok(width(line) <= capacity + 1e-9, `${label}: line ${i} too wide "${line}"`);
    if (i > 0) assert.ok(!NO_BREAK_BEFORE.includes(line[0]), `${label}: line ${i} starts with "${line[0]}"`);
    if (i < lines.length - 1) assert.ok(!NO_BREAK_AFTER.includes(line.at(-1)), `${label}: line ${i} ends with "${line.at(-1)}"`);
  });
  return lines;
}

test('the reported case no longer puts "；" at a line start', () => {
  const lines = checkLines('开双闪，把车停到安全平整的地方，拉手刹；车上的人到护栏外', STEP_TEXT, 'tire');
  assert.ok(lines.length >= 2);
});

test('numbers and Latin words are not split', () => {
  const lines = checkLines('在车后来车方向放三角警告牌：普通道路 50 米以外，高速公路 150 米以外', STEP_TEXT, 'sign');
  for (const line of lines) assert.ok(!/^\d/.test(line) || /^(50|150)/.test(line), line);
  assert.ok(lines.every((l) => !l.endsWith('5') || l.endsWith('150')));
});

test('opening brackets do not stay at a line end', () => {
  checkLines('一手握拳，拳眼放在肚脐上方两横指处，另一手包住拳头（孕妇或很胖的人改放胸骨下半段）', STEP_TEXT, 'fist');
});

test('every flow step wraps cleanly on the step page', () => {
  for (const flow of Object.values(FLOWS)) {
    for (const [id, step] of Object.entries(flow.steps)) checkLines(step.text, STEP_TEXT, `${flow.id}.${id}`);
  }
});

test('CPR instructions wrap cleanly', () => {
  for (const key of ['cprCompressInstruction', 'cprBreathsInstruction', 'cprSwitch']) checkLines(STRINGS[key], CPR_TEXT, key);
});

test('empty text gives no lines', () => {
  assert.deepEqual(wrapLines(''), []);
});
