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
