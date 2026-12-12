// 头部动作：点头 / 摇头确认，抬头 / 低头切换显示，以及按压节奏估计（实验）。
// 纯逻辑部分可以在 Node 里测试；传感器只在 startMotion 里接触。

// 点头摇头：过滤低置信度结果，并防止一次动作触发两次。
export function createGestureGate({ minConfidence = 0.55, cooldownMs = 1200 } = {}) {
  let last = -Infinity;
  return {
    accept(event, now = Date.now()) {
      if (!event || (event.gesture !== 'nod' && event.gesture !== 'shake')) return null;
      if (typeof event.confidence === 'number' && event.confidence < minConfidence) return null;
      if (now - last < cooldownMs) return null;
      last = now;
      return event.gesture;
    },
  };
}

const RAD = 180 / Math.PI;

function angleBetween(a, b) {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const na = Math.hypot(a[0], a[1], a[2]);
  const nb = Math.hypot(b[0], b[1], b[2]);
  if (!na || !nb) return 0;
  return Math.acos(Math.max(-1, Math.min(1, dot / (na * nb)))) * RAD;
}

// 抬头 / 低头：以开始时的头部姿态为基准（看着屏幕读题时），
// 重力方向偏离基准超过 enterDeg 视为低头（看病人、专心按压），回到 exitDeg 以内视为抬头。
// 不依赖设备坐标轴的方向，只看偏离角度；先做低通滤波，滤掉按压时的上下起伏。
export function createTiltDetector({ enterDeg = 28, exitDeg = 16, alpha = 0.12, warmup = 8 } = {}) {
  let g = null;
  let base = null;
  let samples = 0;
  let mode = 'up';
  return {
    get mode() {
      return mode;
    },
    calibrate() {
      base = g ? [...g] : null;
    },
    feed(x, y, z) {
      if (![x, y, z].every(Number.isFinite)) return { mode, changed: false, angle: 0 };
      g = g ? [g[0] + alpha * (x - g[0]), g[1] + alpha * (y - g[1]), g[2] + alpha * (z - g[2])] : [x, y, z];
      samples += 1;
      if (!base) {
        if (samples >= warmup) base = [...g];
        return { mode, changed: false, angle: 0 };
      }
      const angle = angleBetween(g, base);
      const before = mode;
      if (mode === 'up' && angle > enterDeg) mode = 'down';
      else if (mode === 'down' && angle < exitDeg) mode = 'up';
      return { mode, changed: before !== mode, angle };
    },
  };
}

// 按压节奏估计（实验）：按压时头部会随身体上下起伏。取加速度模长，减去慢速均值，
// 统计向上过零的间隔。没有研究验证过用头部运动测按压频率，只在信号明显时给出估计。
export function createRhythmEstimator({ windowMs = 6000, minGapMs = 330, minBeats = 6, minAmplitude = 0.35 } = {}) {
  let slow = null;
  let prev = 0;
  let beats = [];
  let energy = 0;
  return {
    feed(x, y, z, t) {
      if (![x, y, z, t].every(Number.isFinite)) return null;
      const m = Math.hypot(x, y, z);
      slow = slow === null ? m : slow + 0.05 * (m - slow);
      const v = m - slow;
      energy = energy + 0.05 * (v * v - energy);
      if (prev <= 0 && v > 0 && (beats.length === 0 || t - beats[beats.length - 1] >= minGapMs)) beats.push(t);
      prev = v;
      beats = beats.filter((b) => t - b <= windowMs);
      return this.rate(t);
    },
    rate(t) {
      if (beats.length < minBeats || Math.sqrt(energy) < minAmplitude) return null;
      const span = beats[beats.length - 1] - beats[0];
      if (span <= 0 || t - beats[beats.length - 1] > 1500) return null;
      return Math.round(((beats.length - 1) * 60000) / span);
    },
  };
}

// 节奏和目标比较：100–120 次/分为合适。
export function rhythmAdvice(rate) {
  if (!rate) return '';
  if (rate < 95) return 'slow';
  if (rate > 125) return 'fast';
  return 'ok';
}

// 打开加速度计。设备或预览不支持时返回空操作。
export function startMotion(onSample, frequency = 30) {
  if (typeof Accelerometer === 'undefined') return { stop() {} };
  let sensor;
  try {
    sensor = new Accelerometer({ frequency });
  } catch (e) {
    return { stop() {} };
  }
  sensor.addEventListener('reading', () => onSample(sensor.x, sensor.y, sensor.z, Date.now()));
  sensor.addEventListener('error', () => {});
  try {
    sensor.start();
  } catch (e) {
    return { stop() {} };
  }
  return {
    stop() {
      try { sensor.stop(); } catch (e) { /* ignore */ }
    },
  };
}

// 在页面上开启点头摇头识别（0.17 起支持）；不支持时什么也不做。
export function enableHeadGestures(page, mode = 'normal') {
  if (page && typeof page.enableWorldAwareness === 'function') {
    try {
      page.enableWorldAwareness({ mode });
      return true;
    } catch (e) {
      return false;
    }
  }
  return false;
}
