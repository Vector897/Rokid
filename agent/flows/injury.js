// 首页"出血 / 烫伤"入口：先分清是哪一种，再进入对应流程。
export default {
  id: 'injury',
  title: '出血 / 烫伤',
  source: '同"大出血按压止血"和"烫伤和烧伤"两个流程',
  reviewed: false,
  start: 'which',
  steps: {
    which: { image: 'cool-water', type: 'question', text: '是被开水、热油或火烫伤、烧伤的吗？', yes: 'burn', no: 'bleed' },
    burn: { image: 'cool-water', type: 'link', text: '烫伤：先冲凉水，眼镜帮你计时 20 分钟', flow: 'burn', next: 'done' },
    bleed: { image: 'press-wound', type: 'link', text: '出血：马上用布直接用力压住伤口', flow: 'bleeding', next: 'done' },
    done: { type: 'end', text: '处理完毕；伤势重或止不住时拨打 120' },
  },
};
