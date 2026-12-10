// 监听电池状态，并接收页面 onNetworkStatus 回调传来的网络变化。
//
// 网络默认按"在线"处理，只有宿主明确通知离线时才切换：实测浏览器预览里
// navigator.onLine 一开始就是 false（网络其实正常），直接读它会误报离线。
// 即使误判为在线，语音请求失败也只是静默跳过，不影响急救步骤。

export function watchDeviceStatus(onChange, nav = typeof navigator === 'undefined' ? undefined : navigator) {
  const state = { online: true, level: null, charging: false };
  let stopped = false;
  const emit = () => {
    if (!stopped) onChange({ ...state });
  };

  let battery = null;
  const onBattery = () => {
    state.level = battery.level;
    state.charging = battery.charging;
    emit();
  };
  try {
    if (nav && typeof nav.getBattery === 'function') {
      nav.getBattery().then((b) => {
        if (stopped) return;
        battery = b;
        b.addEventListener('levelchange', onBattery);
        b.addEventListener('chargingchange', onBattery);
        onBattery();
      }, () => {});
    }
  } catch (e) {
    battery = null;
  }

  emit();
  return {
    // 由页面的 onNetworkStatus(event) 调用。
    setOnline(value) {
      const next = Boolean(value);
      if (next === state.online) return;
      state.online = next;
      emit();
    },
    stop() {
      stopped = true;
      if (battery) {
        battery.removeEventListener('levelchange', onBattery);
        battery.removeEventListener('chargingchange', onBattery);
      }
    },
  };
}
