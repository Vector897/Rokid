// 所有流程的登记表。页面通过 id 查找流程。
import triage from './triage.js';
import aed from './aed.js';

export const FLOWS = {
  [triage.id]: triage,
  [aed.id]: aed,
};

// 有专门页面的流程，不走通用步骤页。
export const DEDICATED_PAGES = {
  cpr: '/pages/cpr/index',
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
