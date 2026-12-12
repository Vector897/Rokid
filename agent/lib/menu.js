// 首页菜单：只显示已经上线的流程，支持上下移动焦点和分页显示。

// 目录里的顺序就是菜单顺序；group: emergency（急救）/ skill（速成技能）。
export const CATALOG = [
  { id: 'triage', label: '有人倒地', group: 'emergency' },
  { id: 'ask-ai', label: '语音问答（随时插话）', group: 'voice' },
  { id: 'cpr', label: '心肺复苏（胸外按压）', group: 'emergency' },
  { id: 'aed', label: 'AED 使用', group: 'emergency' },
  { id: 'choking', label: '气道异物（海姆立克法）', group: 'emergency' },
  { id: 'stroke', label: '中风识别（中风 120）', group: 'emergency' },
  { id: 'bleeding', label: '大出血按压止血', group: 'emergency' },
  { id: 'burn', label: '烫伤和烧伤', group: 'emergency' },
  { id: 'recovery', label: '侧卧复原体位', group: 'emergency' },
  { id: 'extinguisher', label: '灭火器使用', group: 'skill' },
  { id: 'gas-leak', label: '燃气泄漏', group: 'skill' },
  { id: 'fire-escape', label: '火灾逃生', group: 'skill' },
  { id: 'earthquake', label: '地震避险', group: 'skill' },
  { id: 'jump-start', label: '汽车搭电启动', group: 'skill' },
  { id: 'spare-tire', label: '更换备胎', group: 'skill' },
  { id: 'summary', label: '急救记录（时间线）', group: 'tool' },
];

// 首页：三个主打场景 + 问 AI + 更多场景 + 急救记录。
export const HOME_ITEMS = [
  { id: 'triage', label: '有人倒地', sub: '判断 · 按压 · AED', icon: 'cpr-hands', hero: true },
  { id: 'choking', label: '有人噎住', sub: '海姆立克', icon: 'heimlich-fist', hero: true },
  { id: 'injury', label: '出血 / 烫伤', sub: '止血 · 冲水计时', icon: 'press-wound', hero: true },
  { id: 'ask-ai', label: '问 AI', hero: false },
  { id: 'more', label: '更多场景', hero: false },
  { id: 'summary', label: '急救记录', hero: false },
];

// "更多场景"页：首页没有直接放出来的流程。
export const MORE_ITEMS = CATALOG.filter((item) => !['triage', 'ask-ai', 'summary'].includes(item.id));

export const GROUP_LABELS = { emergency: '急救', skill: '技能', tool: '记录', voice: '问AI' };

// 只保留能打开的条目。
export function availableItems(catalog, routeFor) {
  return catalog
    .map((item) => ({ ...item, url: routeFor(item.id) }))
    .filter((item) => item.url);
}

// 循环移动焦点。
export function moveFocus(focus, delta, length) {
  if (length <= 0) return 0;
  return (((focus + delta) % length) + length) % length;
}

// 一屏只能显示几行，返回包含焦点的那一页。
export function visibleWindow(items, focus, size) {
  if (items.length <= size) return { start: 0, rows: items.map((item, i) => ({ ...item, index: i, focused: i === focus })) };
  const start = Math.floor(focus / size) * size;
  const rows = items.slice(start, start + size).map((item, k) => ({ ...item, index: start + k, focused: start + k === focus }));
  return { start, rows };
}
