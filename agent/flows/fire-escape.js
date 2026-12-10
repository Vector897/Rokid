// 建筑火灾逃生。
export default {
  id: 'fire-escape',
  title: '火灾逃生',
  source: '应急管理部消防救援局公众消防安全常识（火场逃生自救）',
  reviewed: false,
  start: 'alert',
  steps: {
    alert: { type: 'info', text: '发现起火：大声呼喊提醒其他人', next: 'door' },
    door: { type: 'question', text: '开门前用手背摸一下门把手，烫吗？', yes: 'seal', no: 'go' },
    go: { type: 'info', text: '用湿毛巾捂住口鼻，弯腰低姿，沿疏散指示走楼梯', next: 'no-lift' },
    'no-lift': { type: 'info', text: '不要坐电梯，不要回去拿东西', next: 'outside' },
    outside: { type: 'end', text: '到室外安全处拨打 119，不要再进去' },
    seal: { type: 'info', text: '门外可能有火：不要开门，用湿毛巾、床单堵住门缝', next: 'signal' },
    signal: {
      type: 'info',
      text: '到靠窗的地方，拨打 119 说清位置，用手电或鲜艳衣物向外求救',
      next: 'wait',
    },
    wait: { type: 'end', text: '等待救援，不要跳楼' },
  },
};
