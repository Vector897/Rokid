// 把流程状态转换成页面要显示的内容，并处理按键。纯逻辑，可在 Node 里测试。
import { createSession, currentStep, next, answer, back, stepsToEnd } from './flow-engine.js';
import { t } from './strings.zh-CN.js';
import { wrapLines, STEP_TEXT_WITH_IMAGE } from './typeset.js';
import { guideOf } from './guides.js';

export function startFlow(flow, now = Date.now()) {
  return { state: createSession(flow, now), ui: { focus: 0 } };
}

export function formatSeconds(total) {
  const s = Math.max(0, Math.ceil(total));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function progressText(stepNumber, remaining) {
  if (remaining === 0) return t('progressLast').replace('{n}', stepNumber);
  return t('progress').replace('{n}', stepNumber).replace('{m}', remaining);
}

// 页面渲染用的数据。
export function viewOf(flow, state, ui) {
  const step = currentStep(flow, state);
  const guide = guideOf(step.image);
  const stepNumber = state.history.length + 1;
  const remaining = stepsToEnd(flow, state.current);
  const base = {
    title: flow.title,
    text: step.text,
    lines: guide ? wrapLines(step.text, STEP_TEXT_WITH_IMAGE) : wrapLines(step.text),
    guide,
    lottie: step.lottie || (guide ? guide.lottie : ''),
    showAddress: step.showAddress === true,
    progress: progressText(stepNumber, remaining),
    progressPercent: Math.round((stepNumber / (stepNumber + remaining)) * 100),
    kind: step.type,
    ended: state.ended,
    canGoBack: state.history.length > 0,
    options: [],
    hint: '',
  };
  switch (step.type) {
    case 'question':
      return {
        ...base,
        options: [t('yes'), t('no')].map((label, i) => ({ label, focused: ui.focus === i })),
        hint: t('hintQuestion'),
      };
    case 'timer':
      return { ...base, hint: t('hintTimer') };
    case 'link':
      return { ...base, hint: t('hintLink') };
    case 'end':
      return { ...base, hint: t('hintEnd') };
    default:
      return { ...base, hint: state.ended ? t('hintEnd') : t('hintNext') };
  }
}

// 处理一次按键。返回新的 state/ui、是否接管了默认行为，以及需要页面执行的动作：
//   { type: 'link', flow }  打开另一个流程
//   { type: 'exit' }        离开流程页
//   { type: 'timer', seconds } 进入了计时步骤，页面开始倒计时
export function reduceKey(flow, state, ui, code, now = Date.now()) {
  const step = currentStep(flow, state);
  const result = (s, u, handled, effect = null) => ({ state: s, ui: u, handled, effect });

  if (code === 'Backspace') {
    if (state.history.length === 0) return result(state, ui, false, { type: 'exit' });
    return withEntryEffect(flow, back(flow, state, now), { focus: 0 }, true, null);
  }

  if (step.type === 'question') {
    if (code === 'ArrowUp' || code === 'ArrowDown') {
      return result(state, { focus: ui.focus === 0 ? 1 : 0 }, true);
    }
    if (code === 'Enter') {
      return withEntryEffect(flow, answer(flow, state, ui.focus === 0, now), { focus: 0 }, true, null);
    }
    return result(state, ui, false);
  }

  if (code !== 'Enter') return result(state, ui, false);

  if (state.ended || step.type === 'end') return result(state, ui, true, { type: 'exit' });
  if (step.type === 'link') {
    return withEntryEffect(flow, next(flow, state, now), { focus: 0 }, true, { type: 'link', flow: step.flow });
  }
  return withEntryEffect(flow, next(flow, state, now), { focus: 0 }, true, null);
}

// 点选"是/否"按钮（触屏或预览里点击）。
export function chooseOption(flow, state, index, now = Date.now()) {
  const step = currentStep(flow, state);
  if (step.type !== 'question') return { state, ui: { focus: 0 }, handled: false, effect: null };
  return withEntryEffect(flow, answer(flow, state, index === 0, now), { focus: 0 }, true, null);
}

// 计时结束时自动进入下一步。
export function timerDone(flow, state, now = Date.now()) {
  const step = currentStep(flow, state);
  if (step.type !== 'timer') return { state, ui: { focus: 0 }, handled: false, effect: null };
  return withEntryEffect(flow, next(flow, state, now), { focus: 0 }, true, null);
}

function withEntryEffect(flow, state, ui, handled, effect) {
  // 进入计时步骤时通知页面开始倒计时；已有的跳转动作优先。
  const step = currentStep(flow, state);
  if (!effect && !state.ended && step.type === 'timer') {
    return { state, ui, handled, effect: { type: 'timer', seconds: step.seconds } };
  }
  return { state, ui, handled, effect };
}
