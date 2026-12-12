import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guideModels } from '../server/guide-models.js';
import { firstAidGreeting, firstAidInstructions } from '../server/first-aid-prompt.js';

test('first-aid role always puts calling 120 first and forbids diagnosis', () => {
  assert.match(firstAidGreeting, /120/);
  assert.match(firstAidInstructions, /拨打 120/);
  assert.match(firstAidInstructions, /不做诊断/);
  assert.match(firstAidInstructions, /100 到 120 次/);
});

test('MiniMax defaults keep thinking disabled', () => {
  const m = guideModels({ MINIMAX_LLM_API_KEY: 'k1', MINIMAX_TTS_API_KEY: 'k2' });
  assert.equal(m.llm.url, 'https://api.minimax.cn/v1/chat/completions');
  assert.deepEqual(m.llm.params, { model: 'MiniMax-M3', thinking: { type: 'disabled' } });
  assert.equal(m.tts.vendor, 'minimax');
});

test('generic OpenAI-compatible LLM settings take priority and skip MiniMax-only params', () => {
  const m = guideModels({
    LLM_URL: 'https://api.openai-next.com/v1/chat/completions',
    LLM_MODEL: 'MiniMax-M3',
    LLM_API_KEY: 'gateway',
    MINIMAX_LLM_API_KEY: 'unused',
    MINIMAX_TTS_API_KEY: 'tts',
  });
  assert.equal(m.llm.api_key, 'gateway');
  assert.deepEqual(m.llm.params, { model: 'MiniMax-M3' });
});

test('missing or placeholder keys are rejected with the env file name', () => {
  assert.throws(() => guideModels({ MINIMAX_TTS_API_KEY: 'x' }), /server\/\.env\.shengwang/);
  assert.throws(() => guideModels({ LLM_API_KEY: 'replace-me', MINIMAX_TTS_API_KEY: 'x' }), /LLM_API_KEY/);
  assert.throws(() => guideModels({ LLM_API_KEY: 'k', LLM_URL: 'http://plain', MINIMAX_TTS_API_KEY: 'x' }), /HTTPS/);
});
