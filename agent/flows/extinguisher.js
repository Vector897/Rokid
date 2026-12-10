// 手提式灭火器使用："提、拔、握、压"；油锅起火单独处理。
export default {
  id: 'extinguisher',
  title: '灭火器使用',
  source: '应急管理部消防救援局公众消防安全常识（手提式灭火器"提拔握压"、油锅起火处置）',
  reviewed: false,
  start: 'judge',
  steps: {
    judge: {
      type: 'question',
      text: '火很小（刚起火、没有超过人高），而且你身后有退路吗？',
      yes: 'oil',
      no: 'leave',
    },
    leave: { type: 'link', text: '火太大不要扑救：立即离开，拨打 119', flow: 'fire-escape', next: 'left' },
    left: { type: 'end', text: '离开后不要再回去' },
    oil: { type: 'question', text: '是油锅着火吗？', yes: 'lid', no: 'lift' },
    lid: { type: 'info', text: '关火，盖上锅盖或湿毛巾闷灭，千万不要用水浇', next: 'out' },
    lift: { type: 'info', text: '提：提起灭火器，站在上风方向，离火 2–3 米', next: 'pull' },
    pull: { type: 'info', text: '拔：拔掉保险销', next: 'aim' },
    aim: { type: 'info', text: '握：一手握住喷管，对准火焰根部', next: 'press' },
    press: { type: 'info', text: '压：用力压下压把，左右扫射火焰根部，慢慢向前推进', next: 'out' },
    out: { type: 'question', text: '火灭了吗？', yes: 'after', no: 'leave' },
    after: { type: 'end', text: '继续观察防止复燃，并拨打 119 报告' },
  },
};
