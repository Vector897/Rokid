// 侧卧复原体位：有正常呼吸但没有意识时使用。
export default {
  id: 'recovery',
  title: '侧卧复原体位',
  source: '中国红十字会救护员培训内容（复原卧位）；2020 AHA 与美国红十字会急救指南',
  reviewed: false,
  start: 'check',
  steps: {
    check: {
      type: 'question',
      text: '他有正常呼吸但叫不醒，而且没有怀疑颈椎或脊柱受伤吗？',
      yes: 'arm-near',
      no: 'spine',
    },
    spine: { type: 'end', text: '怀疑颈椎或脊柱受伤时尽量不要搬动；拨打 120，持续观察呼吸' },
    'arm-near': { type: 'info', text: '跪在他身旁，把靠近你的手臂向上弯成直角，掌心朝上', next: 'arm-far' },
    'arm-far': { type: 'info', text: '把另一只手拉过胸前，手背贴在他靠近你这侧的脸颊上', next: 'knee' },
    knee: { type: 'info', text: '把远处那条腿的膝盖立起来，脚掌踩地', next: 'roll' },
    roll: { image: 'recovery', type: 'info', text: '一手按住他脸颊边的手，一手拉住膝盖，把他翻向你成侧卧', next: 'airway' },
    airway: { image: 'recovery', type: 'info', text: '上面的腿弯成直角，头稍后仰，嘴朝下，让口中液体流出', next: 'watch' },
    watch: { type: 'end', text: '拨打 120，持续观察呼吸；一旦呼吸停止，立即开始按压' },
  },
};
