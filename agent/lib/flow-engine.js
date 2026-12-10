// 流程状态机：只做纯计算，不碰界面、计时器和存储，方便在 Node 里测试。
//
// 流程数据格式：
// {
//   id, title, source, reviewed,
//   start: '步骤 id',
//   steps: {
//     [id]: { type: 'info',     text, next }            // 下一步 -> next；next 为 null 表示结束
//           | { type: 'question', text, yes, no }       // 回答是/否
//           | { type: 'timer',    text, seconds, next } // 计时步骤，计时由页面负责
//           | { type: 'link',     text, flow, next? }   // 跳转到另一个流程（由页面处理），next 可选
//           | { type: 'end',      text }
//   }
// }

export const STEP_TYPES = ['info', 'question', 'timer', 'link', 'end'];

function targetsOf(step) {
  switch (step.type) {
    case 'question':
      return [step.yes, step.no];
    case 'info':
    case 'timer':
    case 'link':
      return step.next == null ? [] : [step.next];
    default:
      return [];
  }
}

// 检查流程数据，返回错误列表；空数组表示没有问题。
export function validateFlow(flow) {
  const errors = [];
  if (!flow || typeof flow !== 'object') return ['flow must be an object'];
  if (!flow.id) errors.push('missing id');
  if (!flow.title) errors.push('missing title');
  if (!flow.source) errors.push('missing source');
  if (typeof flow.reviewed !== 'boolean') errors.push('reviewed must be boolean');
  const steps = flow.steps || {};
  if (!flow.start || !steps[flow.start]) errors.push(`start step "${flow.start}" not found`);

  for (const [id, step] of Object.entries(steps)) {
    if (!STEP_TYPES.includes(step.type)) {
      errors.push(`step "${id}" has unknown type "${step.type}"`);
      continue;
    }
    if (!step.text) errors.push(`step "${id}" missing text`);
    if (step.type === 'question' && (step.yes == null || step.no == null)) {
      errors.push(`question "${id}" needs both yes and no`);
    }
    if (step.type === 'timer' && !(Number.isFinite(step.seconds) && step.seconds > 0)) {
      errors.push(`timer "${id}" needs positive seconds`);
    }
    if (step.type === 'link' && !step.flow) errors.push(`link "${id}" missing flow`);
    for (const target of targetsOf(step)) {
      if (!steps[target]) errors.push(`step "${id}" points to missing step "${target}"`);
    }
  }

  // 从起点出发到达不了的步骤，多半是写错了。
  if (flow.start && steps[flow.start]) {
    const seen = new Set();
    const queue = [flow.start];
    while (queue.length) {
      const id = queue.shift();
      if (seen.has(id) || !steps[id]) continue;
      seen.add(id);
      queue.push(...targetsOf(steps[id]));
    }
    for (const id of Object.keys(steps)) {
      if (!seen.has(id)) errors.push(`step "${id}" is unreachable`);
    }
  }
  return errors;
}

export function createSession(flow, now = Date.now()) {
  const errors = validateFlow(flow);
  if (errors.length) throw new Error(`invalid flow "${flow && flow.id}": ${errors.join('; ')}`);
  return Object.freeze({
    flowId: flow.id,
    current: flow.start,
    history: Object.freeze([]),
    ended: flow.steps[flow.start].type === 'end',
    log: Object.freeze([{ at: now, step: flow.start, action: 'start' }]),
  });
}

export function currentStep(flow, state) {
  return flow.steps[state.current];
}

function moveTo(flow, state, target, action, now) {
  if (target == null) {
    return Object.freeze({
      ...state,
      ended: true,
      log: Object.freeze([...state.log, { at: now, step: state.current, action }, { at: now, step: state.current, action: 'end' }]),
    });
  }
  return Object.freeze({
    ...state,
    current: target,
    history: Object.freeze([...state.history, state.current]),
    ended: flow.steps[target].type === 'end',
    log: Object.freeze([...state.log, { at: now, step: state.current, action }]),
  });
}

// 前进：用于 info、timer、link 步骤。
export function next(flow, state, now = Date.now()) {
  if (state.ended) return state;
  const step = currentStep(flow, state);
  if (step.type === 'question') throw new Error(`step "${state.current}" is a question; use answer()`);
  if (step.type === 'end') return state;
  return moveTo(flow, state, step.next ?? null, 'next', now);
}

// 回答是/否：只用于 question 步骤。
export function answer(flow, state, yes, now = Date.now()) {
  if (state.ended) return state;
  const step = currentStep(flow, state);
  if (step.type !== 'question') throw new Error(`step "${state.current}" is not a question`);
  return moveTo(flow, state, yes ? step.yes : step.no, yes ? 'yes' : 'no', now);
}

// 后退一步；已经在起点时不变。
export function back(flow, state, now = Date.now()) {
  if (state.history.length === 0) return state;
  const previous = state.history[state.history.length - 1];
  return Object.freeze({
    ...state,
    current: previous,
    history: Object.freeze(state.history.slice(0, -1)),
    ended: false,
    log: Object.freeze([...state.log, { at: now, step: state.current, action: 'back' }]),
  });
}

// 从某一步到结束最少还要几步（不含当前这一步）。流程有分支，取最短的一条。
export function stepsToEnd(flow, stepId) {
  const isTerminal = (id) => {
    const step = flow.steps[id];
    return step.type === 'end' || (step.type !== 'question' && step.next == null);
  };
  if (isTerminal(stepId)) return 0;
  const seen = new Set([stepId]);
  let frontier = [stepId];
  for (let depth = 1; frontier.length; depth++) {
    const nextFrontier = [];
    for (const id of frontier) {
      for (const target of targetsOf(flow.steps[id])) {
        if (seen.has(target)) continue;
        if (isTerminal(target)) return depth;
        seen.add(target);
        nextFrontier.push(target);
      }
    }
    frontier = nextFrontier;
  }
  return 0;
}
