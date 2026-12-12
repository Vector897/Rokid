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

// 中国站（声网）
const CN = { AGORA_AREA: 'CN' };

test('China: Fengming ASR, MiniMax defaults keep thinking disabled', () => {
  const m = guideModels({ ...CN, MINIMAX_LLM_API_KEY: 'k1', MINIMAX_TTS_API_KEY: 'k2' });
  assert.deepEqual(m.asr, { vendor: 'fengming', language: 'zh-CN' });
  assert.equal(m.llm.url, 'https://api.minimax.cn/v1/chat/completions');
  assert.deepEqual(m.llm.params, { model: 'MiniMax-M3', thinking: { type: 'disabled' } });
  assert.equal(m.tts.params.key, 'k2');
  assert.equal(m.tts.params.url, undefined);
  assert.equal(m.tts.credential_mode, undefined);
});

test('China: keys are required and the error names the China env file', () => {
  assert.throws(() => guideModels({ ...CN, MINIMAX_TTS_API_KEY: 'x' }), /server\/\.env\.shengwang/);
  assert.throws(() => guideModels({ ...CN, LLM_API_KEY: 'k' }), /MINIMAX_TTS_API_KEY/);
});

test('OpenAI-compatible LLM settings take priority and skip MiniMax-only params', () => {
  const m = guideModels({
    ...CN,
    LLM_URL: 'https://api.openai-next.com/v1/chat/completions',
    LLM_MODEL: 'MiniMax-M3',
    LLM_API_KEY: 'gateway',
    MINIMAX_LLM_API_KEY: 'unused',
    MINIMAX_TTS_API_KEY: 'tts',
  });
  assert.equal(m.llm.api_key, 'gateway');
  assert.deepEqual(m.llm.params, { model: 'MiniMax-M3' });
  assert.throws(() => guideModels({ ...CN, LLM_API_KEY: 'k', LLM_URL: 'http://plain', MINIMAX_TTS_API_KEY: 'x' }), /HTTPS/);
  assert.throws(() => guideModels({ ...CN, LLM_API_KEY: 'replace-me', MINIMAX_TTS_API_KEY: 'x' }), /LLM_API_KEY/);
});

// 国际站（Agora）
const EU = { AGORA_AREA: 'EU' };

test('Global with no keys: ARES Chinese ASR and Agora-managed LLM and TTS', () => {
  const m = guideModels(EU);
  assert.deepEqual(m.asr, { vendor: 'ares', language: 'zh-CN' });
  assert.equal(m.llm.credential_mode, 'managed');
  assert.equal(m.llm.vendor, 'openai');
  assert.equal(m.llm.api_key, undefined);
  assert.deepEqual(m.llm.params, { model: 'gpt-4.1-mini' });
  assert.equal(m.tts.credential_mode, 'managed');
  assert.equal(m.tts.vendor, 'minimax');
  assert.equal(m.tts.params.key, undefined);
  assert.equal(m.tts.params.model, 'speech-2.8-turbo');
  assert.equal(m.tts.params.voice_setting.voice_id, 'Chinese (Mandarin)_News_Anchor');
});

test('Global rejects models that managed mode does not offer', () => {
  assert.throws(() => guideModels({ ...EU, LLM_MODEL: 'MiniMax-M3' }), /Managed LLM/);
  assert.throws(() => guideModels({ ...EU, MINIMAX_TTS_MODEL: 'speech-02-turbo' }), /Managed MiniMax/);
  assert.deepEqual(guideModels({ ...EU, LLM_MODEL: 'gpt-5-mini' }).llm.params, { model: 'gpt-5-mini' });
});

test('Global with own keys switches to bring-your-own per category', () => {
  const m = guideModels({
    ...EU,
    LLM_URL: 'https://api.openai-next.com/v1/chat/completions',
    LLM_MODEL: 'MiniMax-M3',
    LLM_API_KEY: 'gw',
    MINIMAX_TTS_API_KEY: 'intl',
  });
  assert.equal(m.llm.credential_mode, undefined);
  assert.equal(m.llm.api_key, 'gw');
  assert.equal(m.tts.credential_mode, undefined);
  assert.equal(m.tts.params.key, 'intl');
  assert.equal(m.tts.params.url, 'wss://api-uw.minimax.io/ws/v1/t2a_v2');
});

test('glasses context is trimmed to one short line', async () => {
  const { cleanContext } = await import('../server/sessions.js');
  assert.equal(cleanContext('心肺复苏\n已进行 1 分钟<script>'), '心肺复苏 已进行 1 分钟script');
  assert.equal(cleanContext(42), '');
  assert.equal(cleanContext('长'.repeat(300)).length, 200);
});
