// 烫伤和烧伤："冲、脱、泡、盖、送"。
export default {
  id: 'burn',
  title: '烫伤和烧伤',
  source: '中国红十字会救护员培训内容（烧烫伤"冲脱泡盖送"）；2020 AHA 与美国红十字会急救指南（凉水冲洗约 20 分钟）',
  reviewed: false,
  start: 'away',
  steps: {
    away: { type: 'info', text: '先让伤者离开热源，确认你自己是安全的', next: 'cool' },
    cool: { image: 'cool-water', type: 'timer', text: '冲：用流动的凉水冲伤处，不要用冰', seconds: 1200, next: 'remove' },
    remove: {
      type: 'info',
      text: '脱：在水里小心脱掉衣物，粘住的不要硬扯，可以剪开；摘掉戒指、手表',
      next: 'soak',
    },
    soak: { type: 'info', text: '泡：还疼就继续泡在凉水里', next: 'cover' },
    cover: {
      type: 'info',
      text: '盖：用干净的布或保鲜膜轻轻盖住；不要涂牙膏、酱油、药膏，不要挑破水泡',
      next: 'severe',
    },
    severe: {
      type: 'question',
      text: '面积比伤者手掌大，或在脸、手、脚、会阴，或是化学、电烧伤吗？',
      yes: 'send',
      no: 'minor',
    },
    send: { type: 'end', text: '送：拨打 120 或尽快送医院' },
    minor: { type: 'end', text: '小面积轻度烫伤：继续观察，起水泡或加重时就医' },
  },
};
