// 急救时间线：记录"几点几分做了什么"，急救人员到场后可以直接看。纯逻辑。

export const MAX_ENTRIES = 300;
const SHORT = 22;

export function createTimeline() {
  return { entries: [] };
}

export function addEntry(timeline, at, text) {
  if (!text) return timeline;
  const entries = [...timeline.entries, { at, text: String(text) }];
  return { entries: entries.slice(-MAX_ENTRIES) };
}

// 合并两份时间线（例如本地文件读出来之前已经记了几条），按时间排序去重。
export function mergeTimelines(a, b) {
  const seen = new Set();
  const all = [...a.entries, ...b.entries]
    .filter((e) => {
      const key = `${e.at}|${e.text}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((x, y) => x.at - y.at);
  return { entries: all.slice(-MAX_ENTRIES) };
}

export function shortText(text) {
  const s = String(text);
  return s.length > SHORT ? `${s.slice(0, SHORT)}…` : s;
}

const pad = (n) => String(n).padStart(2, '0');

// 固定按北京时间（UTC+8，无夏令时）显示。不用 Date 的本地时间方法：
// 实测预览运行环境的本地时区换算结果不稳定，同一时刻会得到不同的小时和分钟。
export const CHINA_OFFSET_MINUTES = 480;

export function formatClock(ms, offsetMinutes = CHINA_OFFSET_MINUTES) {
  const total = Math.floor((ms + offsetMinutes * 60000) / 1000);
  const daySeconds = ((total % 86400) + 86400) % 86400;
  const h = Math.floor(daySeconds / 3600);
  const m = Math.floor((daySeconds % 3600) / 60);
  const s = daySeconds % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

// 把流程引擎的一条操作日志翻译成时间线文字；不值得记录的返回 null。
export function describeAction(flow, entry) {
  const step = flow.steps[entry.step];
  switch (entry.action) {
    case 'start':
      return `开始：${flow.title}`;
    case 'yes':
    case 'no':
      return `${shortText(step.text)} → ${entry.action === 'yes' ? '是' : '否'}`;
    case 'next':
      return step.type === 'link' ? `转入：${shortText(step.text)}` : `完成：${shortText(step.text)}`;
    case 'end':
      return `结束：${flow.title}`;
    default:
      return null;
  }
}

export function summaryLines(timeline, now) {
  if (timeline.entries.length === 0) return { header: '还没有记录', lines: [] };
  const first = timeline.entries[0].at;
  const minutes = Math.max(0, Math.floor((now - first) / 60000));
  return {
    header: `开始于 ${formatClock(first)}，已过 ${minutes} 分钟，共 ${timeline.entries.length} 条`,
    lines: timeline.entries.map((e) => `${formatClock(e.at)}  ${e.text}`),
  };
}

export function serialize(timeline) {
  return JSON.stringify({ version: 1, entries: timeline.entries });
}

export function deserialize(text) {
  try {
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.entries)) return createTimeline();
    const entries = data.entries
      .filter((e) => e && Number.isFinite(e.at) && typeof e.text === 'string')
      .slice(-MAX_ENTRIES);
    return { entries };
  } catch (e) {
    return createTimeline();
  }
}
