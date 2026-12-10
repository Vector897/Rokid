// 所有界面文字集中在这里，页面只引用键名。
export const STRINGS = {
  appTitle: '急救助手',
  callFirst: '紧急情况，先拨打 120',
  disclaimer: '本应用不能替代急救培训和急救人员',
  goodSamaritan: '自愿施救受法律保护（民法典第 184 条）',
  menuHint: '上下：选择　确认：打开',
  yes: '是',
  no: '否',
  hintNext: '确认：下一步　返回：上一步',
  hintQuestion: '上下：选择　确认：回答',
  hintTimer: '计时中　确认：跳过',
  hintLink: '确认：进入',
  hintEnd: '确认：结束',
  notReady: '该流程尚未上线',
  cprTrainedQuestion: '你受过心肺复苏培训吗？（没有就选"否"，只按压不吹气）',
  cprRate: '每分钟 {n} 次',
  cprElapsed: '已进行 {t}',
  cprCompressLabel: '按压',
  cprBreathsLabel: '人工呼吸',
  cprCompressInstruction: '双手掌根叠放胸部正中，跟着节拍用力下压 5–6 厘米，每次让胸廓完全回弹',
  cprBreathsInstruction: '开放气道，吹气 2 次，每次约 1 秒，看到胸廓起伏',
  cprSwitch: '已满 2 分钟：有人就换人按压；AED 到了立即使用',
  cprHintRun: '不要停，直到急救人员接手　返回：退出',
  cprResume: '继续按压',
  cprHintBreaths: '吹完 2 次按确认，继续按压',
  unreviewed: '内容待专业人员复核',
};

export function t(key) {
  return Object.prototype.hasOwnProperty.call(STRINGS, key) ? STRINGS[key] : key;
}
