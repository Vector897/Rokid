// 发现有人倒地时的判断流程（面向未经培训的普通人）。
export default {
  id: 'triage',
  title: '有人倒地',
  source:
    '中国红十字会救护员培训内容；《2016 中国心肺复苏专家共识》（中国研究型医院学会心肺复苏学专业委员会）；2020 AHA 心肺复苏与心血管急救指南',
  reviewed: false,
  start: 'safe',
  steps: {
    safe: { type: 'info', text: '先确认周围环境安全', next: 'check' },
    check: { image: 'tap-shoulders', type: 'question', text: '拍打双肩、大声呼喊，他有反应吗？', yes: 'responsive', no: 'call' },
    call: {
      image: 'call-120', showAddress: true, type: 'info',
      text: '大声呼救，拨打 120 并开免提；请旁人去取 AED',
      next: 'breathing',
    },
    breathing: {
      image: 'check-breathing', type: 'question',
      text: '看胸口起伏 10 秒：有正常呼吸吗？（只有喘息算没有）',
      yes: 'recovery',
      no: 'cpr',
    },
    cpr: { image: 'cpr-hands', type: 'link', text: '没有正常呼吸：立即开始胸外按压', flow: 'cpr', next: 'keep-going' },
    'keep-going': { type: 'end', text: '持续按压，直到 AED 到达或急救人员接手' },
    recovery: { image: 'recovery', type: 'link', text: '有呼吸：摆成复原体位，持续观察', flow: 'recovery', next: 'monitor' },
    monitor: { type: 'end', text: '持续观察呼吸；一旦呼吸停止，立即开始按压' },
    responsive: { type: 'info', text: '有反应：问他哪里不舒服，需要时拨打 120', next: 'stay' },
    stay: { type: 'end', text: '陪着他并观察，等待急救人员' },
  },
};
