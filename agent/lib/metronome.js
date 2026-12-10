// 心肺复苏节拍和计数。纯逻辑：时间由调用方传入，方便测试，也不会累积计时误差。
//
// 依据：《2016 中国心肺复苏专家共识》；2020 AHA 心肺复苏指南。
// 按压频率每分钟 100–120 次，这里取 110；成人按压深度 5–6 厘米并让胸廓完全回弹；
// 未经培训的施救者只做胸外按压；受过培训的按 30:2 做按压和人工呼吸；约每 2 分钟换人按压。

export const RATE_PER_MIN = 110;
export const BEAT_MS = 60000 / RATE_PER_MIN;
export const COMPRESSIONS_PER_CYCLE = 30;
export const BREATH_PAUSE_MS = 10000;
export const SWITCH_EVERY_MS = 120000;
export const MODES = ['hands-only', '30:2'];

export function createCpr(mode, now) {
  if (!MODES.includes(mode)) throw new Error(`unknown CPR mode "${mode}"`);
  return {
    mode,
    startedAt: now,
    phase: 'compress',
    phaseStartedAt: now,
    phaseBeats: 0,
    totalCompressions: 0,
    cycles: 0,
    switchPrompts: 0,
  };
}

// 推进到 now，返回新状态和这段时间里发生的事件：
//   'beat'    一次按压节拍
//   'breaths' 30 次按压完成，进入人工呼吸
//   'resume'  人工呼吸结束，继续按压
//   'switch'  又过了 2 分钟，提示换人、检查 AED
export function advance(state, now) {
  const s = { ...state };
  const events = [];

  for (let guard = 0; guard < 10000; guard++) {
    if (s.phase === 'compress') {
      const limit = s.mode === '30:2' ? COMPRESSIONS_PER_CYCLE : Infinity;
      const occurred = now >= s.phaseStartedAt ? Math.floor((now - s.phaseStartedAt) / BEAT_MS) + 1 : 0;
      const target = Math.min(occurred, limit);
      while (s.phaseBeats < target) {
        s.phaseBeats += 1;
        s.totalCompressions += 1;
        events.push('beat');
      }
      if (s.phaseBeats >= limit) {
        s.phase = 'breaths';
        s.phaseStartedAt = s.phaseStartedAt + (limit - 1) * BEAT_MS + BEAT_MS;
        s.phaseBeats = 0;
        events.push('breaths');
        continue;
      }
      break;
    }
    // 人工呼吸阶段
    if (now - s.phaseStartedAt >= BREATH_PAUSE_MS) {
      s.phase = 'compress';
      s.phaseStartedAt = s.phaseStartedAt + BREATH_PAUSE_MS;
      s.cycles += 1;
      events.push('resume');
      continue;
    }
    break;
  }

  const switches = Math.floor((now - s.startedAt) / SWITCH_EVERY_MS);
  if (switches > s.switchPrompts) {
    s.switchPrompts = switches;
    events.push('switch');
  }
  return { state: s, events };
}

// 人工呼吸做完了，提前恢复按压。
export function resumeNow(state, now) {
  if (state.phase !== 'breaths') return state;
  return { ...state, phase: 'compress', phaseStartedAt: now, phaseBeats: 0, cycles: state.cycles + 1 };
}

// 距离下一次需要更新的毫秒数（下一拍、呼吸结束或换人提示，取最早的）。
export function msUntilNext(state, now) {
  const candidates = [state.startedAt + (state.switchPrompts + 1) * SWITCH_EVERY_MS - now];
  if (state.phase === 'compress') {
    candidates.push(state.phaseStartedAt + state.phaseBeats * BEAT_MS - now);
  } else {
    candidates.push(state.phaseStartedAt + BREATH_PAUSE_MS - now);
  }
  return Math.max(0, Math.min(...candidates));
}

// 页面显示用的计数。
export function counters(state, now) {
  const elapsedMs = Math.max(0, now - state.startedAt);
  return {
    elapsedSeconds: Math.floor(elapsedMs / 1000),
    inCycle: state.phaseBeats,
    total: state.totalCompressions,
    breathSecondsLeft: state.phase === 'breaths'
      ? Math.max(0, Math.ceil((state.phaseStartedAt + BREATH_PAUSE_MS - now) / 1000))
      : 0,
  };
}
