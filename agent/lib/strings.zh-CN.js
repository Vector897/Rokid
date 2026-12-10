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
  unreviewed: '内容待专业人员复核',
};

export function t(key) {
  return Object.prototype.hasOwnProperty.call(STRINGS, key) ? STRINGS[key] : key;
}
