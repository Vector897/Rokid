// 路边更换备胎。
export default {
  id: 'spare-tire',
  title: '更换备胎',
  source: '《中华人民共和国道路交通安全法实施条例》第六十条、第六十八条（警告标志距离）；车辆用户手册通用换胎步骤',
  reviewed: false,
  start: 'stop',
  steps: {
    stop: { type: 'info', text: '开双闪，把车停到安全平整的地方，拉手刹；车上的人到护栏外', next: 'sign' },
    sign: {
      type: 'info',
      text: '在车后来车方向放三角警告牌：普通道路 50 米以外，高速公路 150 米以外',
      next: 'loosen',
    },
    loosen: {
      type: 'info',
      text: '取出备胎和千斤顶；先把这个轮子的螺丝各拧松一圈，不要拧下来',
      next: 'jack',
    },
    jack: { type: 'info', text: '千斤顶放在车身指定支撑点（见说明书），顶到轮胎离地', next: 'off' },
    off: { type: 'info', text: '拧下全部螺丝，取下坏轮胎，平放到车底下以防千斤顶滑落', next: 'on' },
    on: { type: 'info', text: '装上备胎，先用手把螺丝拧上', next: 'tighten' },
    tighten: { type: 'info', text: '放下千斤顶，再按对角顺序把螺丝拧紧', next: 'done' },
    done: { type: 'end', text: '收好工具和警告牌；备胎多是临时胎，按说明限速，尽快去修' },
  },
};
