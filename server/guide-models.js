// 语音识别、大模型、语音合成的配置。所有密钥只在服务端，不进入眼镜安装包。
//
// 两种站点：
//   中国站（AGORA_AREA=CN，声网）：凤鸣中文识别 + 自带密钥的大模型 + MiniMax 语音合成（活动手册的做法）。
//   国际站（AGORA_AREA=AP/EU/US，Agora）：ARES 中文识别；大模型和语音合成默认用 Agora 托管模式
//     （credential_mode: managed，不需要自己的密钥，见 docs.agora.io/en/ai/build/managed-mode）。
//     填了自己的密钥时改用自带密钥。
// 大模型自带密钥时，任何 OpenAI 兼容的 Chat Completions 接口都可以（LLM_URL / LLM_API_KEY / LLM_MODEL）。

const placeholder = (value) => !value || /^(replace[-_]|your[-_]|<)/i.test(value);

export const MANAGED_LLM_MODELS = ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-5-nano', 'gpt-5-mini'];
export const MANAGED_TTS_MODELS = ['speech-2.6-turbo', 'speech-2.8-turbo'];

export function guideModels(env = process.env) {
  const pick = (...names) => {
    for (const name of names) {
      const value = env[name]?.trim();
      if (!placeholder(value)) return value;
    }
    return undefined;
  };
  const area = (env.AGORA_AREA || 'CN').trim().toUpperCase();
  const china = area === 'CN';
  const envFile = china ? 'server/.env.shengwang' : 'server/.env.agora';
  const missing = (...names) => new Error(`Set ${names.join(' or ')} in ${envFile}.`);

  // 语音识别
  const language = pick('AGORA_ASR_LANGUAGE') || 'zh-CN';
  const asr = china ? { vendor: 'fengming', language } : { vendor: 'ares', language };

  // 大模型
  const llmKey = pick('LLM_API_KEY', 'MINIMAX_LLM_API_KEY');
  let llm;
  if (llmKey) {
    const url = pick('LLM_URL', 'MINIMAX_LLM_URL') || 'https://api.minimax.cn/v1/chat/completions';
    let endpoint;
    try {
      endpoint = new URL(url);
    } catch {
      throw new Error('Set LLM_URL to a valid HTTPS Chat Completions endpoint.');
    }
    if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.search || endpoint.hash)
      throw new Error('Set LLM_URL to an HTTPS endpoint without credentials, query or fragment.');
    const model = pick('LLM_MODEL', 'MINIMAX_LLM_MODEL') || 'MiniMax-M3';
    // 关闭思考只对 MiniMax 官方接口的 MiniMax-M3 生效；其他接口不传这个参数。
    const minimaxThinkingOff = model === 'MiniMax-M3' && endpoint.hostname === 'api.minimax.cn';
    llm = {
      url,
      api_key: llmKey,
      params: { model, ...(minimaxThinkingOff ? { thinking: { type: 'disabled' } } : {}) },
    };
  } else if (!china) {
    const model = pick('LLM_MODEL') || 'gpt-4.1-mini';
    if (!MANAGED_LLM_MODELS.includes(model))
      throw new Error(`Managed LLM supports ${MANAGED_LLM_MODELS.join(', ')}; set LLM_API_KEY to use ${model}.`);
    llm = {
      credential_mode: 'managed',
      vendor: 'openai',
      url: 'https://api.openai.com/v1/chat/completions',
      params: { model },
    };
  } else {
    throw missing('LLM_API_KEY', 'MINIMAX_LLM_API_KEY');
  }

  // 语音合成（MiniMax）
  const ttsKey = pick('MINIMAX_TTS_API_KEY');
  const ttsModel = pick('MINIMAX_TTS_MODEL') || 'speech-2.8-turbo';
  const voice_setting = { voice_id: pick('MINIMAX_TTS_VOICE_ID') || (china ? 'female-shaonv' : 'Chinese (Mandarin)_News_Anchor') };
  const audio_setting = { sample_rate: 16000 };
  let tts;
  if (ttsKey) {
    tts = {
      vendor: 'minimax',
      params: {
        key: ttsKey,
        ...(pick('MINIMAX_GROUP_ID') ? { group_id: pick('MINIMAX_GROUP_ID') } : {}),
        // 国际站自带密钥要用 MiniMax 国际版（minimax.io）的密钥；中国站沿用默认地址。
        ...(china ? {} : { url: pick('MINIMAX_TTS_URL') || 'wss://api-uw.minimax.io/ws/v1/t2a_v2' }),
        model: ttsModel,
        voice_setting,
        audio_setting,
      },
    };
  } else if (!china) {
    if (!MANAGED_TTS_MODELS.includes(ttsModel))
      throw new Error(`Managed MiniMax TTS supports ${MANAGED_TTS_MODELS.join(', ')}.`);
    tts = {
      credential_mode: 'managed',
      vendor: 'minimax',
      params: { url: 'wss://api.minimax.io/ws/v1/t2a_v2', model: ttsModel, voice_setting, audio_setting },
    };
  } else {
    throw missing('MINIMAX_TTS_API_KEY');
  }

  return { asr, llm, tts };
}
