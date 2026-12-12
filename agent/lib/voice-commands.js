// 语音指令：把识别出的文字转成操作，并管理识别会话的自动重启。

const WORDS = {
  callFamily: ['打给家人', '呼叫家人', '打电话', '打给妈妈'],
  notify: ['通知家人', '发给家人', '发送记录', '发位置'],
  ask: ['提问', '问问题', '问一下', '问AI', '问ai'],
  back: ['返回', '上一步', '后退', '退出'],
  repeat: ['重复', '再说', '没听清', '再来一遍'],
  next: ['下一步', '继续', '好了', '完成', '下一个', '做完了'],
  no: ['没有', '不是', '不对', '没', '否', '不'],
  yes: ['是', '有', '对', '嗯', '好'],
};
const ORDER = ['callFamily', 'notify', 'ask', 'back', 'repeat', 'next', 'no', 'yes'];
const MAX_LEN = 6;

// 只接受很短的指令，避免把播报内容（例如"请回答是或否"）误识别成指令。
export function parseCommand(text) {
  if (!text) return null;
  const clean = String(text).replace(/[\s，。,.!！?？、]/g, '');
  if (!clean || clean.length > MAX_LEN) return null;
  const hasYes = WORDS.yes.some((w) => clean.includes(w));
  const hasNo = WORDS.no.some((w) => clean.includes(w));
  for (const kind of ORDER) {
    if (!WORDS[kind].some((w) => clean.includes(w))) continue;
    if ((kind === 'yes' || kind === 'no') && hasYes && hasNo && !clean.startsWith('没') && !clean.startsWith('不')) return null;
    return kind;
  }
  return null;
}

export function defaultRecognizerFactory() {
  if (typeof SpeechRecognition === 'undefined') return null;
  return () => {
    const r = new SpeechRecognition();
    r.lang = 'zh-CN';
    r.continuous = false;
    r.interimResults = false;
    return r;
  };
}

const FATAL = ['not-allowed', 'service-not-allowed', 'audio-capture'];

// 识别结束后自动重新开始；遇到权限类错误就停止并标记不可用。
export function createListener(factory = defaultRecognizerFactory(), schedule = (fn, ms) => setTimeout(fn, ms)) {
  let active = false;
  let disabled = !factory;
  let current = null;
  let onCommand = null;
  let failures = 0;

  const begin = () => {
    if (!active || disabled) return;
    let r;
    try {
      r = factory();
    } catch (e) {
      disabled = true;
      return;
    }
    current = r;
    r.onresult = (event) => {
      failures = 0;
      const list = event.results && event.results[event.resultIndex || 0];
      const text = list && list[0] && list[0].transcript;
      const cmd = parseCommand(text);
      if (cmd && onCommand) onCommand(cmd, text);
    };
    r.onerror = (event) => {
      if (FATAL.includes(event && event.error)) disabled = true;
      else failures += 1;
    };
    r.onend = () => {
      current = null;
      if (active && !disabled) schedule(begin, Math.min(5000, 300 * (failures + 1)));
    };
    try {
      r.start();
    } catch (e) {
      disabled = true;
      current = null;
    }
  };

  return {
    get available() {
      return !disabled;
    },
    start(handler) {
      onCommand = handler;
      if (active) return;
      active = true;
      begin();
    },
    stop() {
      active = false;
      if (current) {
        try { current.abort(); } catch (e) { /* ignore */ }
        current = null;
      }
    },
  };
}
