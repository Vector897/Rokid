// 自动体外除颤器（AED）使用步骤。
export default {
  id: 'aed',
  title: 'AED 使用',
  source: '中国红十字会救护员培训内容；2020 AHA 心肺复苏与心血管急救指南；国家卫健委《公共场所自动体外除颤器配置指南（试行）》',
  reviewed: false,
  start: 'open',
  steps: {
    open: {
      type: 'info',
      text: 'AED 到了：放在患者头旁，打开盖子或按电源键，之后跟着 AED 语音提示做',
      next: 'expose',
    },
    expose: { type: 'info', text: '解开衣服露出胸部；胸口湿就先擦干', next: 'pads' },
    pads: {
      image: 'aed-pads', type: 'info',
      text: '按电极片上的图贴：一片贴右锁骨下方，一片贴左乳头外侧腋下（儿童有儿童电极片优先用）',
      next: 'plug',
    },
    plug: { type: 'info', text: '把电极片插头插进 AED（有的已经连好）', next: 'analyze' },
    analyze: { type: 'info', text: 'AED 分析心律时大声说"都别碰他"，任何人不要接触患者', next: 'shock' },
    shock: { type: 'question', text: 'AED 提示需要电击吗？', yes: 'press', no: 'cpr-no-shock' },
    press: { type: 'info', text: '再确认没人接触患者，按下闪烁的电击按钮', next: 'cpr-after-shock' },
    'cpr-after-shock': {
      type: 'link',
      text: '电击后立即继续胸外按压，约 2 分钟后 AED 会再次分析',
      flow: 'cpr',
      next: 'repeat',
    },
    'cpr-no-shock': { type: 'link', text: '不需要电击：立即继续胸外按压', flow: 'cpr', next: 'repeat' },
    repeat: { type: 'end', text: '按 AED 提示循环，直到急救人员接手；电极片不要撕下' },
  },
};
