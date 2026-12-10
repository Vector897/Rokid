// 地震避险。
export default {
  id: 'earthquake',
  title: '地震避险',
  source: '应急管理部与中国地震局公众防震避险常识（伏地、遮挡、手抓牢）',
  reviewed: false,
  start: 'where',
  steps: {
    where: { type: 'question', text: '你现在在室内吗？', yes: 'cover', no: 'open-area' },
    cover: { type: 'info', text: '伏地：就近躲到结实的桌子下或内墙角，护住头和脖子，抓牢', next: 'stay' },
    stay: { type: 'info', text: '晃动时不要往外跑，不要坐电梯，不要跳楼', next: 'after' },
    after: { type: 'info', text: '晃动停止后关掉燃气和电源，走楼梯有序撤到空旷地方', next: 'aftershock' },
    'open-area': { type: 'info', text: '远离楼房、电线杆、广告牌，到空旷处蹲下护住头', next: 'aftershock' },
    aftershock: { type: 'end', text: '小心余震；被困时保存体力，敲击水管或墙壁求救' },
  },
};
