// 示意图：单绿色 SVG，放在 assets/guides/。步骤数据里用 image: 'cpr-hands' 引用。
// 语音问答页也用它：根据声网对话式 AI 的实时字幕找出对应的图。

export const GUIDES = {
  'tap-shoulders': { caption: '拍双肩，大声呼喊' },
  'check-breathing': { caption: '看胸口起伏 10 秒' },
  'call-120': { caption: '拨打 120，开免提' },
  'cpr-hands': { caption: '掌根叠放胸口正中' },
  'cpr-push': { caption: '手臂伸直，垂直下压' },
  'aed-pads': { caption: '右胸上方 + 左侧腋下' },
  recovery: { caption: '侧卧，上面的腿弯曲' },
  'heimlich-fist': { caption: '拳眼在肚脐上两横指' },
  'infant-back': { caption: '趴前臂，头低，拍背' },
  'press-wound': { caption: '用布直接用力按住' },
  'cool-water': { caption: '流动凉水冲 20 分钟' },
};

// 有 Lottie 动画版本的示意图（由 scripts/build-lottie.py 从同名 SVG 生成）。
// 按压姿势图不做动画：它出现在节拍器页面，动画节奏会和节拍声对不上。
export const ANIMATED = new Set([
  'tap-shoulders', 'check-breathing', 'call-120', 'cpr-hands', 'aed-pads', 'recovery',
  'heimlich-fist', 'infant-back', 'press-wound', 'cool-water',
]);

export function guideOf(id) {
  if (!id || !Object.prototype.hasOwnProperty.call(GUIDES, id)) return null;
  return {
    id,
    src: `/assets/guides/${id}.svg`,
    lottie: ANIMATED.has(id) ? `/assets/lottie/${id}.json` : '',
    caption: GUIDES[id].caption,
  };
}

// 弹窗状态对应的小动画。
export const POPUP_ICONS = {
  sending: '/assets/lottie/sending.json',
  ringing: '/assets/lottie/call-120.json',
  done: '/assets/lottie/check.json',
  connected: '/assets/lottie/check.json',
};

// AI 说话内容里的关键词 → 示意图。先匹配的优先，越具体的越靠前。
const GUIDE_RULES = [
  ['aed-pads', ['电极片', '贴片', '除颤']],
  ['infant-back', ['婴儿', '拍背']],
  ['heimlich-fist', ['海姆立克', '腹部冲击', '肚脐上', '噎']],
  ['recovery', ['复原体位', '侧卧', '侧躺']],
  ['press-wound', ['止血', '按住伤口', '压住伤口', '出血']],
  ['cool-water', ['冲水', '凉水', '冷水', '烫伤', '烧伤']],
  ['check-breathing', ['呼吸', '胸口起伏']],
  ['cpr-push', ['手臂伸直', '垂直', '用力下压', '5到6厘米', '5-6厘米', '5–6厘米']],
  ['cpr-hands', ['按压', '胸口正中', '掌根', '心肺复苏']],
  ['tap-shoulders', ['拍打', '拍肩', '有没有反应', '有反应']],
  ['call-120', ['120', '急救电话']],
];

export function matchGuide(text) {
  if (!text) return null;
  const clean = String(text).replace(/\s+/g, '');
  for (const [id, words] of GUIDE_RULES) {
    if (words.some((w) => clean.includes(w))) return id;
  }
  return null;
}

// 用户说的话里的联络意图。
const INTENT_RULES = [
  ['call-family', ['打给家人', '给家人打电话', '打电话给家人', '打给妈妈', '打给爸爸', '呼叫家人', '联系家人']],
  ['send-report', ['发给家人', '通知家人', '发送记录', '发给医生', '把情况发', '发位置', '发送位置']],
];

export function matchIntent(text) {
  if (!text) return null;
  const clean = String(text).replace(/[\s，。,.!！?？、]/g, '');
  for (const [id, words] of INTENT_RULES) {
    if (words.some((w) => clean.includes(w))) return id;
  }
  return null;
}
