// 中风识别：中国卒中学会推广的"中风 120"口诀（1 看脸，2 查手臂，0 聆听语言）。
export default {
  id: 'stroke',
  title: '中风识别',
  source: '中国卒中学会"中风 120"识别口诀；国家卫健委脑卒中防治科普',
  reviewed: false,
  start: 'face',
  steps: {
    face: { type: 'question', text: '1 看脸：让他笑一笑，两边脸不对称、嘴角歪吗？', yes: 'call', no: 'arm' },
    arm: { type: 'question', text: '2 查手臂：让他平举双臂，有一侧无力或垂下来吗？', yes: 'call', no: 'speech' },
    speech: { type: 'question', text: '0 聆听：让他说一句话，说话含糊或说不出来吗？', yes: 'call', no: 'other' },
    other: {
      type: 'question',
      text: '有没有突然剧烈头痛、看不清东西、站不稳或走路不稳？',
      yes: 'call',
      no: 'watch',
    },
    call: { type: 'info', text: '可能是中风：立即拨打 120，告诉对方"疑似中风"', next: 'time' },
    time: { type: 'info', text: '记下发病时间（最后一次看到他正常的时间），医生要靠它决定治疗', next: 'care' },
    care: { type: 'info', text: '让他躺下或靠坐，不要给吃喝，不要自行喂药', next: 'stay' },
    stay: { type: 'end', text: '陪着他等急救人员；若失去意识且没有正常呼吸，立即开始按压' },
    watch: { type: 'end', text: '暂未发现中风信号；之后出现任何一项，立即拨打 120' },
  },
};
