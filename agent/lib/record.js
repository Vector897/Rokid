// 页面写时间线的入口：拿不到 App 实例时静默跳过。
export function record(text) {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    if (app && typeof app.record === 'function') app.record(text);
  } catch (e) {
    /* 记录失败不影响急救步骤 */
  }
}

export function readTimeline() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    return app && app.globalData ? app.globalData.timeline : null;
  } catch (e) {
    return null;
  }
}

export function clearTimeline() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    if (app && typeof app.clearTimeline === 'function') app.clearTimeline();
  } catch (e) {
    /* ignore */
  }
}

export function recordCount() {
  const timeline = readTimeline();
  return timeline && Array.isArray(timeline.entries) ? timeline.entries.length : 0;
}

// 语音问答里拍过的现场照片数量（本次打开应用期间）。
export function notePhoto() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    if (app && app.globalData) app.globalData.photos = (app.globalData.photos || 0) + 1;
  } catch (e) {
    /* ignore */
  }
}

export function photoCount() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    return (app && app.globalData && app.globalData.photos) || 0;
  } catch (e) {
    return 0;
  }
}
