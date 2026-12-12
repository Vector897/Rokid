import { POPUP_ICONS } from './guides.js';

// 通知家人（前端演示）：发送急救报告、呼叫家人。
// 当前版本不真正发送或拨号，只演示界面流程，弹窗上标注"演示"。
// 真正发送需要后端接入群机器人或短信，拨号需要声网 SIP 外呼，均为下一步工作。

export const DEMO_CONTACT = { name: '妈妈', channel: '微信' };

const SEND_MS = 1400;
const SHOW_MS = 4500;
const RING_MS = 2400;


// setPopup(popup | null)：页面负责显示。popup = { title, lines, demo, state, icon }
export function createNotifier(setPopup, schedule = (fn, ms) => setTimeout(fn, ms), cancel = (id) => clearTimeout(id)) {
  let timers = [];
  let callTimer = null;
  const clear = () => {
    timers.forEach(cancel);
    timers = [];
    if (callTimer) {
      clearInterval(callTimer);
      callTimer = null;
    }
  };
  const later = (fn, ms) => timers.push(schedule(fn, ms));
  const show = (popup) => setPopup(popup ? { ...popup, icon: POPUP_ICONS[popup.state] || '' } : null);

  return {
    sendReport({ records = 0, photos = 0, address = '' } = {}) {
      clear();
      const parts = [`急救记录 ${records} 条`];
      if (photos) parts.push(`现场照片 ${photos} 张`);
      parts.push(address ? '当前位置' : '位置（未获取）');
      show({ title: `正在发送给 ${DEMO_CONTACT.name}…`, lines: [parts.join(' · ')], demo: true, state: 'sending' });
      later(() => {
        show({
          title: `✓ 已送达 ${DEMO_CONTACT.name}（${DEMO_CONTACT.channel}）`,
          lines: [parts.join(' · '), address ? address : ''].filter(Boolean),
          demo: true,
          state: 'done',
        });
        later(() => show(null), SHOW_MS);
      }, SEND_MS);
    },
    callFamily() {
      clear();
      show({ title: `正在呼叫 ${DEMO_CONTACT.name}…`, lines: ['对方接通后会听到你的位置和情况'], demo: true, state: 'ringing' });
      later(() => {
        let seconds = 0;
        const showCall = () =>
          show({
            title: `已接通 ${DEMO_CONTACT.name} · 00:${String(seconds).padStart(2, '0')}`,
            lines: ['已告知：位置、病人情况、120 已拨打'],
            demo: true,
            state: 'connected',
          });
        showCall();
        callTimer = setInterval(() => {
          seconds += 1;
          showCall();
          if (seconds >= 6) {
            clear();
            show(null);
          }
        }, 1000);
      }, RING_MS);
    },
    stop() {
      clear();
    },
  };
}
