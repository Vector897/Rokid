// 外伤大出血：直接压迫止血；四肢出血压不住时用止血带。
export default {
  id: 'bleeding',
  title: '大出血止血',
  source: '中国红十字会救护员培训内容（止血包扎）；2020 AHA 与美国红十字会急救指南（出血控制）',
  reviewed: false,
  start: 'object',
  steps: {
    object: {
      type: 'question',
      text: '伤口里扎着刀、玻璃之类的东西吗？',
      yes: 'keep-object',
      no: 'protect',
    },
    'keep-object': {
      type: 'info',
      text: '不要拔出来！用布卷在异物两边垫住压迫固定，拨打 120',
      next: 'lie',
    },
    protect: { type: 'info', text: '有条件先戴手套，或用塑料袋隔开血液', next: 'press' },
    press: { image: 'press-wound', type: 'info', text: '用干净的布或纱布盖住伤口，用手掌直接用力压住', next: 'hold' },
    hold: {
      type: 'info',
      text: '持续用力压，不要松手查看；血渗透了就在上面再加一层，不要揭掉',
      next: 'stopped',
    },
    stopped: { type: 'question', text: '压住后出血止住了吗？', yes: 'bandage', no: 'limb' },
    limb: { type: 'question', text: '出血在手臂或腿上，而且压不住吗？', yes: 'tourniquet', no: 'call' },
    tourniquet: {
      type: 'info',
      text: '有止血带就扎在伤口上方 5–8 厘米处，扎紧到出血停止，记下扎的时间',
      next: 'call',
    },
    call: { image: 'call-120', showAddress: true, type: 'info', text: '出血多或止不住：拨打 120，继续用力压', next: 'lie' },
    lie: { type: 'end', text: '让伤者躺下保暖，持续按压直到急救人员接手' },
    bandage: { type: 'end', text: '用绷带包扎固定，没有骨折时可抬高伤处；伤口深或脏仍要就医' },
  },
};
