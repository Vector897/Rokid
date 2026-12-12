// 所有流程的登记表。页面通过 id 查找流程。
import triage from './triage.js';
import aed from './aed.js';
import choking from './choking.js';
import stroke from './stroke.js';
import bleeding from './bleeding.js';
import burn from './burn.js';
import recovery from './recovery.js';
import extinguisher from './extinguisher.js';
import gasLeak from './gas-leak.js';
import fireEscape from './fire-escape.js';
import earthquake from './earthquake.js';
import jumpStart from './jump-start.js';
import spareTire from './spare-tire.js';
import injury from './injury.js';

const ALL = [
  triage, aed, choking, stroke, bleeding, burn, recovery,
  extinguisher, gasLeak, fireEscape, earthquake, jumpStart, spareTire, injury,
];

export const FLOWS = Object.fromEntries(ALL.map((flow) => [flow.id, flow]));

// 有专门页面的流程，不走通用步骤页。
export const DEDICATED_PAGES = {
  cpr: '/pages/cpr/index',
  'ask-ai': '/pages/call/index',
  summary: '/pages/summary/index',
  more: '/pages/more/index',
};

export function getFlow(id) {
  return Object.prototype.hasOwnProperty.call(FLOWS, id) ? FLOWS[id] : null;
}

// 打开某个流程时应跳转的页面地址；流程不存在时返回 null。
export function routeFor(id) {
  if (Object.prototype.hasOwnProperty.call(DEDICATED_PAGES, id)) return DEDICATED_PAGES[id];
  if (getFlow(id)) return `/pages/flow/index?flow=${encodeURIComponent(id)}`;
  return null;
}
