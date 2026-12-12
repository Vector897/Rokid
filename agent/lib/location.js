import configuration from '../configuration.js';

// 当前位置：定位 + 经纬度转地址（AIUI 0.21）。拨打 120 时显示，方便念给调度员。
let cache = null;
const CACHE_MS = 2 * 60 * 1000;

function currentPosition(timeout) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('NO_GEOLOCATION'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout, maximumAge: 60000 });
  });
}

export function cachedAddress() {
  return cache && Date.now() - cache.at < CACHE_MS ? cache.text : '';
}

// 返回地址文字；失败返回空字符串。
export async function locateAddress(timeout = 6000) {
  const cached = cachedAddress();
  if (cached) return cached;
  try {
    const position = await currentPosition(timeout);
    const { latitude, longitude } = position.coords;
    let text = `北纬 ${latitude.toFixed(4)}，东经 ${longitude.toFixed(4)}`;
    if (typeof Geocoder !== 'undefined') {
      try {
        const geocoder = new Geocoder({ level: 'street', acceptLanguages: ['zh-CN'] });
        const address = await geocoder.getFromLocation(latitude, longitude);
        if (address && address.formattedAddress) text = address.formattedAddress;
      } catch (e) {
        /* 保留经纬度 */
      }
    }
    cache = { text, at: Date.now() };
    return text;
  } catch (e) {
    return configuration.demoAddress || '';
  }
}
