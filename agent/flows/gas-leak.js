// 室内燃气泄漏处置。
export default {
  id: 'gas-leak',
  title: '燃气泄漏',
  source: '应急管理部与住建部燃气安全公众常识（关阀、开窗、不碰电器、室外报警）',
  reviewed: false,
  start: 'no-spark',
  steps: {
    'no-spark': {
      type: 'info',
      text: '闻到燃气味：不要开关灯和电器，不要在屋里打电话，不要点火',
      next: 'valve',
    },
    valve: { type: 'info', text: '关闭燃气总阀', next: 'window' },
    window: { type: 'info', text: '轻轻打开门窗通风', next: 'leave' },
    leave: { type: 'info', text: '所有人离开屋子，到室外安全的地方', next: 'call' },
    call: { type: 'info', text: '到室外后再拨打燃气公司抢修电话或 119', next: 'wait' },
    wait: { type: 'end', text: '等专业人员检查确认安全后再进屋' },
  },
};
