// 汽车电瓶亏电时用另一辆车搭电启动。
export default {
  id: 'jump-start',
  title: '汽车搭电启动',
  source: '车辆用户手册通用搭电步骤（先正后负接线、负极接发动机裸露金属、反序拆线）',
  reviewed: false,
  start: 'prepare',
  steps: {
    prepare: {
      type: 'info',
      text: '两车熄火、拉手刹；确认两车电瓶电压相同（一般都是 12V）',
      next: 'red-dead',
    },
    'red-dead': { type: 'info', text: '红色夹子一头：夹没电车电瓶的正极（+）', next: 'red-good' },
    'red-good': { type: 'info', text: '红色夹子另一头：夹救援车电瓶的正极（+）', next: 'black-good' },
    'black-good': { type: 'info', text: '黑色夹子一头：夹救援车电瓶的负极（−）', next: 'black-dead' },
    'black-dead': {
      type: 'info',
      text: '黑色夹子另一头：夹没电车发动机上的裸露金属，不要夹电瓶负极',
      next: 'run-good',
    },
    'run-good': { type: 'info', text: '启动救援车，让它怠速运转几分钟', next: 'try' },
    try: { type: 'question', text: '没电的车能打着火吗？', yes: 'remove', no: 'help' },
    help: { type: 'info', text: '多试几次仍不行，就先拆线并联系专业救援', next: 'remove' },
    remove: {
      type: 'info',
      text: '按相反顺序拆线：先拆没电车的黑夹子，最后拆没电车的红夹子',
      next: 'charge',
    },
    charge: { type: 'end', text: '打着火后让发动机继续运转一段时间给电瓶充电' },
  },
};
