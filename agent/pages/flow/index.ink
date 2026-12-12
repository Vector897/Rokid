<script def>
{
  "navigationBarTitleText": "急救步骤"
}
</script>

<script setup>
import wx from 'wx';
import { getFlow, routeFor } from '../../flows/index.js';
import {
  startFlow,
  viewOf,
  reduceKey,
  chooseOption,
  timerDone,
  formatSeconds,
} from '../../lib/flow-view.js';
import { currentStep } from '../../lib/flow-engine.js';
import { t } from '../../lib/strings.zh-CN.js';
import { createSpeaker, spokenText } from '../../lib/speech.js';
import { createListener } from '../../lib/voice-commands.js';
import { describeAction } from '../../lib/timeline.js';
import { record, recordCount, photoCount } from '../../lib/record.js';
import { watchDeviceStatus } from '../../lib/device-status.js';
import { powerPolicy } from '../../lib/power.js';
import { createGestureGate, enableHeadGestures } from '../../lib/head.js';
import { locateAddress, cachedAddress } from '../../lib/location.js';
import { createNotifier } from '../../lib/notify.js';

const TOAST_MS = 900;

export default {
  data: {
    title: '',
    progress: '',
    progressPercent: 0,
    segments: [],
    text: '',
    lines: [],
    hint: '',
    options: [],
    hasOptions: false,
    isTimer: false,
    remaining: '',
    notice: '',
    missing: false,
    statusBanner: '',
    guideSrc: '',
    guideCaption: '',
    lottie: '',
    showAddress: false,
    address: '',
    entering: false,
    toast: '',
    popup: null,
    headReady: false,
  },

  onLoad(query) {
    const id = (query && query.flow) || 'triage';
    this.flow = getFlow(id);
    if (!this.flow) {
      this.setData({ missing: true, title: t('notReady'), text: id, hint: t('hintEnd') });
      return;
    }
    this.speaker = createSpeaker();
    this.listener = createListener();
    this.gestures = createGestureGate();
    this.notifier = createNotifier((popup) => {
      if (!this.unloaded) this.setData({ popup });
    });
    this.setData({ headReady: enableHeadGestures(this) });
    this.logged = 0;
    const started = startFlow(this.flow);
    this.apply({ ...started, handled: true, effect: null });
  },

  onShow() {
    if (!this.flow) return;
    this.status = watchDeviceStatus((s) => this.applyStatus(s));
  },

  onHide() {
    this.stopTimer();
    this.stopStatus();
  },

  onUnload() {
    this.unloaded = true;
    this.stopTimer();
    this.stopStatus();
    if (this.notifier) this.notifier.stop();
    if (this.toastTimer) clearTimeout(this.toastTimer);
    if (this.enterTimer) clearTimeout(this.enterTimer);
  },

  onNetworkStatus(event) {
    if (this.status) this.status.setOnline(event.online);
  },

  applyStatus(status) {
    const policy = powerPolicy(status);
    this.speaker.setEnabled(policy.speechAllowed);
    if (policy.listenAllowed) this.listener.start((cmd) => this.onVoice(cmd));
    else this.listener.stop();
    if (policy.banner !== this.data.statusBanner) this.setData({ statusBanner: policy.banner });
  },

  stopStatus() {
    if (this.status) {
      this.status.stop();
      this.status = null;
    }
    if (this.listener) this.listener.stop();
  },

  // 点头 / 摇头（AIUI 环境感知）。判断题：点头是、摇头否；其他步骤：点头进入下一步。
  onHeadGesture(event) {
    if (this.data.missing || !this.flow) return;
    const gesture = this.gestures.accept(event);
    if (!gesture) return;
    const step = currentStep(this.flow, this.state);
    if (step.type === 'question') {
      this.showToast(gesture === 'nod' ? t('nodYes') : t('shakeNo'));
      this.apply(chooseOption(this.flow, this.state, gesture === 'nod' ? 0 : 1));
      return;
    }
    if (gesture === 'nod' && step.type !== 'timer') {
      this.showToast(t('nodNext'));
      this.apply(reduceKey(this.flow, this.state, this.ui, 'Enter'));
    }
  },

  showToast(text) {
    this.setData({ toast: text });
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      if (!this.unloaded) this.setData({ toast: '' });
    }, TOAST_MS);
  },

  onVoice(cmd) {
    if (this.data.missing) return;
    if (cmd === 'notify') {
      this.notifier.sendReport({ records: recordCount(), photos: photoCount(), address: this.data.address || cachedAddress() });
      return;
    }
    if (cmd === 'callFamily') {
      this.notifier.callFamily();
      return;
    }
    if (cmd === 'ask') {
      wx.navigateTo({ url: `/pages/call/index?from=${encodeURIComponent(this.flow.title)}` });
      return;
    }
    if (cmd === 'repeat') {
      this.speaker.repeat();
      return;
    }
    if (cmd === 'back') {
      const result = reduceKey(this.flow, this.state, this.ui, 'Backspace');
      if (result.effect && result.effect.type === 'exit' && !result.handled) wx.navigateBack();
      else this.apply(result);
      return;
    }
    const step = currentStep(this.flow, this.state);
    if (step.type === 'question') {
      if (cmd === 'yes' || cmd === 'no') this.apply(chooseOption(this.flow, this.state, cmd === 'yes' ? 0 : 1));
      return;
    }
    if (cmd === 'next' || cmd === 'yes') this.apply(reduceKey(this.flow, this.state, this.ui, 'Enter'));
  },

  render() {
    const v = viewOf(this.flow, this.state, this.ui);
    const stepKey = `${this.flow.id}:${this.state.current}:${this.state.history.length}`;
    const changed = stepKey !== this.stepKey;
    this.stepKey = stepKey;
    this.setData({
      title: v.title,
      progress: v.progress,
      progressPercent: v.progressPercent,
      segments: Array.from({ length: 10 }, (_, i) => ({ key: i, on: i < Math.round(v.progressPercent / 10) })),
      text: v.text,
      lines: v.lines.map((line, i) => ({ key: i, line })),
      hint: v.hint,
      options: v.options.map((o, i) => ({ ...o, gesture: i === 0 ? '点头' : '摇头' })),
      hasOptions: v.options.length > 0,
      isTimer: v.kind === 'timer',
      guideSrc: v.guide ? v.guide.src : '',
      guideCaption: v.guide ? v.guide.caption : '',
      lottie: v.lottie,
      showAddress: v.showAddress,
      ...(changed ? { entering: true } : {}),
    });
    if (changed) {
      // 新步骤从右侧淡入。
      if (this.enterTimer) clearTimeout(this.enterTimer);
      this.enterTimer = setTimeout(() => {
        if (!this.unloaded) this.setData({ entering: false });
      }, 30);
      if (v.showAddress) this.fetchAddress();
    }
    const step = currentStep(this.flow, this.state);
    this.speaker.sayOnce(stepKey, spokenText(step));
  },

  async fetchAddress() {
    if (this.data.address) return;
    this.setData({ address: cachedAddress() || t('locating') });
    const text = await locateAddress();
    if (!this.unloaded) this.setData({ address: text || t('locationFailed') });
  },

  apply(result) {
    this.state = result.state;
    this.ui = result.ui;
    this.recordNewActions();
    if (currentStep(this.flow, this.state).type !== 'timer') this.stopTimer();
    this.setData({ notice: '' });
    this.render();
    const effect = result.effect;
    if (!effect) return;
    if (effect.type === 'timer') this.startTimer(effect.seconds);
    if (effect.type === 'exit') wx.navigateBack();
    if (effect.type === 'link') {
      const url = routeFor(effect.flow);
      if (url) wx.navigateTo({ url });
      else {
        this.setData({ notice: t('notReady') });
        this.speaker.sayOnce(`missing:${effect.flow}`, t('notReady'));
      }
    }
  },

  recordNewActions() {
    const log = this.state.log;
    for (let i = this.logged; i < log.length; i++) {
      const text = describeAction(this.flow, log[i]);
      if (text) record(text);
    }
    this.logged = log.length;
  },

  startTimer(seconds) {
    this.stopTimer();
    this.remainingSeconds = seconds;
    this.setData({ remaining: formatSeconds(seconds) });
    this.timerId = setInterval(() => {
      this.remainingSeconds -= 1;
      this.setData({ remaining: formatSeconds(this.remainingSeconds) });
      if (this.remainingSeconds <= 0) {
        this.stopTimer();
        this.apply(timerDone(this.flow, this.state));
      }
    }, 1000);
  },

  stopTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  },

  onKeyUp(event) {
    if (this.data.missing) return;
    const result = reduceKey(this.flow, this.state, this.ui, event.code);
    if (result.handled) event.preventDefault();
    if (result.effect && result.effect.type === 'exit' && !result.handled) return;
    this.apply(result);
  },

  tapOption(event) {
    const dataset = (event.currentTarget && event.currentTarget.dataset) || event.target.dataset || {};
    this.apply(chooseOption(this.flow, this.state, Number(dataset.index)));
  },

  tapNext() {
    if (this.data.missing || this.data.hasOptions) return;
    this.apply(reduceKey(this.flow, this.state, this.ui, 'Enter'));
  },
};
</script>

<page>
  <view class="screen" bindtap="tapNext">
    <text ink:if="{{ statusBanner }}" class="status">{{ statusBanner }}</text>
    <view class="top">
      <text class="title">{{ title }}</text>
      <text class="progress">{{ progress }}</text>
    </view>
    <view class="bar">
      <view ink:for="{{ segments }}" class="seg {{ item.on ? 'seg-on' : '' }}"></view>
    </view>
    <view class="step {{ entering ? 'step-enter' : 'step-shown' }}">
      <view ink:if="{{ guideSrc }}" class="figure">
        <lottie-view ink:if="{{ lottie }}" class="guide" src="{{ lottie }}" autoplay="true" loop="true" speed="1.0"></lottie-view>
        <image ink:else class="guide" src="{{ guideSrc }}" mode="aspectFit"></image>
        <text class="caption">{{ guideCaption }}</text>
      </view>
      <view class="words">
        <text ink:for="{{ lines }}" class="{{ guideSrc ? 'step-line small' : 'step-line' }}">{{ item.line }}</text>
        <text ink:if="{{ isTimer }}" class="timer">{{ remaining }}</text>
      </view>
    </view>
    <view ink:if="{{ showAddress }}" class="address">
      <text class="address-label">你的位置</text>
      <text class="address-text">{{ address }}</text>
    </view>
    <view ink:if="{{ hasOptions }}" class="options">
      <button
        ink:for="{{ options }}"
        class="option {{ item.focused ? 'focused' : '' }}"
        data-index="{{ index }}"
        catchtap="tapOption"
      >{{ item.label }} · {{ item.gesture }}</button>
    </view>
    <text ink:if="{{ notice }}" class="notice">{{ notice }}</text>
    <text class="hint">{{ showAddress ? '说"通知家人"：把位置和记录发给家人' : hint }}</text>
    <view ink:if="{{ toast }}" class="toast"><lottie-view class="toast-icon" src="/assets/lottie/check.json" autoplay="true" loop="false"></lottie-view><text class="toast-text">{{ toast }}</text></view>
    <view ink:if="{{ popup }}" class="popup">
      <view class="popup-head">
        <lottie-view ink:if="{{ popup.icon }}" class="popup-icon" src="{{ popup.icon }}" autoplay="true" loop="{{ popup.state === 'sending' || popup.state === 'ringing' }}"></lottie-view>
        <text class="popup-title">{{ popup.title }}</text>
        <text ink:if="{{ popup.demo }}" class="popup-tag">演示</text>
      </view>
      <text ink:for="{{ popup.lines }}" class="popup-line">{{ item }}</text>
    </view>
  </view>
</page>

<style>
.screen {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: 100vh;
  padding: 0 28px;
  box-sizing: border-box;
}

.top {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 6px;
}

.title {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 18px;
  font-weight: 700;
}

.progress {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 18px;
}

.bar {
  display: flex;
  flex-direction: row;
  margin-bottom: 12px;
}

.seg {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  margin-right: 4px;
  background-color: rgba(64, 255, 94, 0.2);
  transition: background-color 300ms ease-out;
}

.seg-on {
  background-color: #40FF5E;
}

.step {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 12px;
  transition: opacity 220ms ease-out, transform 220ms ease-out;
}

.step-enter {
  opacity: 0.2;
  transform: translateX(14px);
}

.step-shown {
  opacity: 1;
  transform: translateX(0px);
}

.figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 136px;
  margin-right: 14px;
  flex-shrink: 0;
}

.guide {
  width: 120px;
  height: 120px;
  border: 1px solid rgba(64, 255, 94, 0.4);
  border-radius: 12px;
}

.caption {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 18px;
  margin-top: 4px;
  text-align: center;
}

.words {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.step-line {
  color: #40FF5E;
  font-size: 22px;
  line-height: 30px;
}

.step-line.small {
  font-size: 20px;
  line-height: 27px;
}

.timer {
  color: #40FF5E;
  font-size: 40px;
  line-height: 46px;
  font-weight: 700;
}

.address {
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(64, 255, 94, 0.6);
  border-radius: 10px;
  padding: 4px 10px;
  margin-bottom: 10px;
}

.address-label {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 18px;
}

.address-text {
  color: #40FF5E;
  font-size: 16px;
  line-height: 22px;
}

.options {
  display: flex;
  flex-direction: row;
  margin-bottom: 12px;
}

.option {
  color: rgba(64, 255, 94, 0.6);
  border: 1px solid rgba(64, 255, 94, 0.4);
  border-radius: 12px;
  width: 132px;
  line-height: 36px;
  font-size: 18px;
  text-align: center;
  margin-right: 16px;
}

.option.focused {
  color: #40FF5E;
  border: 2px solid #40FF5E;
  background-color: rgba(64, 255, 94, 0.08);
}

.notice {
  color: #40FF5E;
  font-size: 16px;
  line-height: 22px;
  margin-bottom: 8px;
}

.hint {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 20px;
}

.status {
  color: #40FF5E;
  font-size: 14px;
  line-height: 20px;
  border: 1px solid rgba(64, 255, 94, 0.4);
  border-radius: 6px;
  padding: 2px 6px;
  margin-bottom: 6px;
}

.toast {
  display: flex;
  flex-direction: row;
  align-items: center;
  position: absolute;
  top: 12px;
  right: 20px;
  border: 2px solid #40FF5E;
  border-radius: 14px;
  padding: 2px 12px;
  background-color: #000000;
}

.toast-text {
  color: #40FF5E;
  font-size: 18px;
  line-height: 24px;
  font-weight: 700;
}

.popup {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 14px;
  border: 2px solid #40FF5E;
  border-radius: 12px;
  padding: 8px 12px;
  background-color: #000000;
}

.popup-head {
  display: flex;
  flex-direction: row;
  align-items: center;
}

.popup-title {
  flex: 1;
  color: #40FF5E;
  font-size: 18px;
  line-height: 24px;
  font-weight: 700;
}

.popup-tag {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 18px;
  border: 1px solid rgba(64, 255, 94, 0.4);
  border-radius: 6px;
  padding: 0 6px;
}

.popup-line {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 20px;
}

.popup-icon {
  width: 28px;
  height: 28px;
  margin-right: 8px;
}

.toast-icon {
  width: 22px;
  height: 22px;
  margin-right: 6px;
}
</style>
