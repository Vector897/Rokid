// 根据网络和电量决定哪些功能可用。纯逻辑。
// 急救步骤、节拍器、计时和时间线都在本地运行，任何情况下都保留。
// 语音播报和语音识别依赖云端服务：断网时关闭。
// 持续监听麦克风比较耗电：电量低于 20% 且没在充电时关闭。

export const LOW_BATTERY = 0.2;

export const BANNERS = {
  offline: '离线：步骤照常可用，语音暂停',
  low: '电量低：已关闭语音指令，请尽快充电',
  both: '离线且电量低：只保留步骤显示，请尽快充电',
};

export function powerPolicy({ online = true, level = null, charging = false } = {}) {
  const offline = !online;
  const lowBattery = typeof level === 'number' && level < LOW_BATTERY && !charging;
  let banner = '';
  if (offline && lowBattery) banner = BANNERS.both;
  else if (offline) banner = BANNERS.offline;
  else if (lowBattery) banner = BANNERS.low;
  return {
    offline,
    lowBattery,
    speechAllowed: !offline,
    listenAllowed: !offline && !lowBattery,
    banner,
  };
}
