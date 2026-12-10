// 所有界面文字集中在这里，页面只引用键名。
export const STRINGS = {
  appTitle: '急救助手',
  callFirst: '紧急情况，先拨打 120',
  disclaimer: '本应用不能替代急救培训和急救人员',
  goodSamaritan: '自愿施救受法律保护（民法典第 184 条）',
};

export function t(key) {
  return Object.prototype.hasOwnProperty.call(STRINGS, key) ? STRINGS[key] : key;
}
