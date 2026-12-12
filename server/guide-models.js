// Server-only BYOK configuration. Keep vendor keys out of the glasses bundle.
// 大模型：任何 OpenAI 兼容的 Chat Completions 接口都可以（LLM_URL / LLM_API_KEY / LLM_MODEL）；
// 不填时沿用活动手册的 MiniMax 配置。语音合成目前固定为 MiniMax。
const placeholder = (value) => !value || /^(replace[-_]|your[-_]|<)/i.test(value);
export function guideModels(env = process.env) {
  const pick = (...names) => {
    for (const name of names) {
      const value = env[name]?.trim();
      if (!placeholder(value)) return value;
    }
    return undefined;
  };
  const required = (...names) => {
    const value = pick(...names);
    if (!value) throw new Error(`Set ${names.join(' or ')} in server/.env.shengwang.`);
    return value;
  };
  const llmKey = required('LLM_API_KEY', 'MINIMAX_LLM_API_KEY');
  const ttsKey = required('MINIMAX_TTS_API_KEY');
  const url = pick('LLM_URL', 'MINIMAX_LLM_URL') || 'https://api.minimax.cn/v1/chat/completions';
  let endpoint;
  try {
    endpoint = new URL(url);
  } catch {
    throw new Error('Set MINIMAX_LLM_URL to a valid HTTPS Chat Completions endpoint.');
  }
  if (
    endpoint.protocol !== 'https:' ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  )
    throw new Error(
      'Set MINIMAX_LLM_URL to an HTTPS endpoint without credentials, query or fragment.',
    );
  const model = pick('LLM_MODEL', 'MINIMAX_LLM_MODEL') || 'MiniMax-M3';
  // 关闭思考只对 MiniMax 官方接口的 MiniMax-M3 生效；其他接口不传这个参数。
  const minimaxThinkingOff = model === 'MiniMax-M3' && endpoint.hostname === 'api.minimax.cn';
  return {
    asr: { vendor: 'fengming', language: 'zh-CN' },
    llm: {
      url,
      api_key: llmKey,
      params: { model, ...(minimaxThinkingOff ? { thinking: { type: 'disabled' } } : {}) },
    },
    tts: {
      vendor: 'minimax',
      params: {
        key: ttsKey,
        ...(env.MINIMAX_GROUP_ID?.trim() ? { group_id: env.MINIMAX_GROUP_ID.trim() } : {}),
        model: env.MINIMAX_TTS_MODEL?.trim() || 'speech-2.8-turbo',
        voice_setting: { voice_id: env.MINIMAX_TTS_VOICE_ID?.trim() || 'female-shaonv' },
        audio_setting: { sample_rate: 16000 },
      },
    },
  };
}
