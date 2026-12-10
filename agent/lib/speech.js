// 语音播报。引擎可注入（测试时用假的），默认使用 AIUI 的 speechSynthesis。
// 运行环境没有语音能力或播报失败时静默跳过，不影响步骤显示。

export const VOICE = 'female-tianmei';

export function defaultEngine() {
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return null;
  return {
    speak(text) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = VOICE;
      speechSynthesis.speak(utterance, 'immediate');
    },
  };
}

// key 用来去重：同一个步骤只播一次，除非调用 repeat()。
export function createSpeaker(engine = defaultEngine()) {
  let lastKey = null;
  let lastText = '';
  let enabled = true;
  const say = (text) => {
    if (!engine || !enabled || !text) return false;
    try {
      engine.speak(text);
      return true;
    } catch (e) {
      return false;
    }
  };
  return {
    get available() {
      return Boolean(engine);
    },
    setEnabled(value) {
      enabled = Boolean(value);
    },
    sayOnce(key, text) {
      if (key === lastKey) return false;
      lastKey = key;
      lastText = text;
      return say(text);
    },
    repeat() {
      return say(lastText);
    },
    reset() {
      lastKey = null;
    },
  };
}

// 步骤播报内容：问题后面加上怎么回答。
export function spokenText(step) {
  if (step.type === 'question') return `${step.text}请回答是或否。`;
  return step.text;
}
