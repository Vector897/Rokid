<script def>
{
  "navigationBarTitleText": "心肺复苏"
}
</script>

<script setup>
import { Sound } from 'audio';
import wx from 'wx';
import { createListener } from '../../lib/voice-commands.js';
import { record, recordCount, photoCount } from '../../lib/record.js';
import { wrapLines } from '../../lib/typeset.js';
import { watchDeviceStatus } from '../../lib/device-status.js';
import { powerPolicy } from '../../lib/power.js';
import { t } from '../../lib/strings.zh-CN.js';
import { formatSeconds } from '../../lib/flow-view.js';
import { createSpeaker } from '../../lib/speech.js';
import { RATE_PER_MIN, createCpr, advance, resumeNow, msUntilNext, counters } from '../../lib/metronome.js';
import {
  createGestureGate,
  createTiltDetector,
  createRhythmEstimator,
  rhythmAdvice,
  enableHeadGestures,
  startMotion,
} from '../../lib/head.js';
import { createNotifier } from '../../lib/notify.js';
import { cachedAddress } from '../../lib/location.js';

const NOTICE_MS = 5000;
const SIDE_TEXT = { fontPx: 16, widthPx: 250 };
const ADVICE = { slow: 'rhythmSlow', fast: 'rhythmFast', ok: 'rhythmOk' };

export default {
  data: {
    isSetup: true,
    question: t('cprTrainedQuestion'),
    questionLines: [],
    options: [],
    big: '',
    giant: '',
    giantOf: '',
    sub: '',
    instructionLines: [],
    elapsed: '',
    rate: '',
    notice: '',
    beatOn: false,
    breathing: false,
    hint: '',
    statusBanner: '',
    view: 'up',
    rhythm: '',
    toast: '',
    popup: null,
  },

  onLoad() {
    this.speaker = createSpeaker();
    this.listener = createListener();
    this.gestures = createGestureGate();
    this.tilt = createTiltDetector();
    this.rhythm = createRhythmEstimator();
    this.notifier = createNotifier((popup) => {
      if (!this.unloaded) this.setData({ popup });
    });
    enableHeadGestures(this);
    this.speaker.sayOnce('cpr:setup', t('cprTrainedQuestion'));
    this.focus = 0;
    this.setData({ questionLines: wrapLines(t('cprTrainedQuestion'), { fontPx: 20, widthPx: 290 }).map((line, i) => ({ key: i, line })) });
    this.renderSetup();
  },

  onHide() {
    this.stopLoop();
    this.stopStatus();
    this.stopMotion();
  },

  onShow() {
    if (this.cpr && !this.loopTimer) this.loop();
    this.status = watchDeviceStatus((s) => this.applyStatus(s));
    this.startMotionTracking();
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

  // 加速度计：抬头 / 低头切换显示；按压节奏估计（实验）。
  startMotionTracking() {
    this.stopMotion();
    this.motion = startMotion((x, y, z, at) => {
      const { mode, changed } = this.tilt.feed(x, y, z);
      if (changed && this.cpr) this.setData({ view: mode });
      if (this.cpr && this.cpr.phase !== 'breaths') {
        const rate = this.rhythm.feed(x, y, z, at);
        const advice = rhythmAdvice(rate);
        const text = rate ? `${t('rhythmLabel')} ${rate}/分 · ${t(ADVICE[advice])}` : '';
        if (text !== this.data.rhythm && (!this.rhythmShownAt || at - this.rhythmShownAt > 1000)) {
          this.rhythmShownAt = at;
          this.setData({ rhythm: text });
        }
      }
    });
  },

  stopMotion() {
    if (this.motion) {
      this.motion.stop();
      this.motion = null;
    }
  },

  onHeadGesture(event) {
    const gesture = this.gestures.accept(event);
    if (!gesture) return;
    if (this.data.isSetup) {
      this.showToast(gesture === 'nod' ? t('nodYes') : t('shakeNo'));
      this.start(gesture === 'nod' ? '30:2' : 'hands-only');
      return;
    }
    if (gesture === 'nod' && this.cpr && this.cpr.phase === 'breaths') {
      this.showToast(t('nodNext'));
      this.resume();
    }
  },

  showToast(text) {
    this.setData({ toast: text });
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      if (!this.unloaded) this.setData({ toast: '' });
    }, 900);
  },

  onVoice(cmd) {
    if (cmd === 'notify') {
      this.notifier.sendReport({ records: recordCount(), photos: photoCount(), address: cachedAddress() });
      return;
    }
    if (cmd === 'callFamily') {
      this.notifier.callFamily();
      return;
    }
    if (cmd === 'ask') {
      this.askAi();
      return;
    }
    if (cmd === 'repeat') {
      this.speaker.repeat();
      return;
    }
    if (cmd === 'back') {
      wx.navigateBack();
      return;
    }
    if (this.data.isSetup) {
      if (cmd === 'yes' || cmd === 'no') this.start(cmd === 'yes' ? '30:2' : 'hands-only');
      return;
    }
    if ((cmd === 'next' || cmd === 'yes') && this.cpr.phase === 'breaths') this.resume();
  },

  // 边按边问：带上已按压时长和次数进入语音问答，语音页继续打节拍。
  askAi() {
    const c = this.cpr ? counters(this.cpr, Date.now()) : null;
    const query = c
      ? `from=${encodeURIComponent('心肺复苏')}&cpr=1&elapsed=${c.elapsedSeconds}&count=${c.total}&mode=${this.cpr.mode}`
      : `from=${encodeURIComponent('心肺复苏')}`;
    wx.navigateTo({ url: `/pages/call/index?${query}` });
  },

  resume() {
    this.stopLoop();
    this.cpr = resumeNow(this.cpr, Date.now());
    this.speaker.sayOnce(`cpr:resume:${this.cpr.cycles}`, t('cprResume'));
    this.loop();
  },

  onUnload() {
    this.unloaded = true;
    if (this.cpr) record(t('cprLogStop').replace('{n}', this.cpr.totalCompressions));
    this.stopLoop();
    this.stopStatus();
    this.stopMotion();
    this.notifier.stop();
    if (this.click) {
      try { this.click.destroy(); } catch (e) { /* ignore */ }
      this.click = null;
    }
  },

  renderSetup() {
    this.setData({
      isSetup: true,
      options: [t('yes'), t('no')].map((label, i) => ({ label, gesture: i === 0 ? '点头' : '摇头', index: i, focused: this.focus === i })),
      hint: t('hintQuestion'),
    });
  },

  start(mode) {
    if (this.cpr) return;
    try {
      this.click = new Sound('/assets/click.wav');
    } catch (e) {
      this.click = null;
    }
    this.cpr = createCpr(mode, Date.now());
    this.tilt.calibrate();
    record(mode === '30:2' ? t('cprLogStart302') : t('cprLogStartHands'));
    this.setData({ isSetup: false, rate: t('cprRate').replace('{n}', RATE_PER_MIN) });
    this.speaker.sayOnce('cpr:start', t('cprCompressInstruction'));
    this.loop();
  },

  loop() {
    const now = Date.now();
    const { state, events } = advance(this.cpr, now);
    this.cpr = state;
    if (events.includes('beat')) this.beat();
    if (events.includes('switch')) {
      this.showNotice(t('cprSwitch'), now);
      record(t('cprLogMinutes').replace('{n}', this.cpr.switchPrompts * 2));
      this.speaker.sayOnce(`cpr:switch:${this.cpr.switchPrompts}`, t('cprSwitch'));
    }
    if (events.includes('breaths')) {
      this.showNotice('', now);
      record(t('cprLogBreaths').replace('{n}', this.cpr.cycles + 1));
      this.speaker.sayOnce(`cpr:breaths:${this.cpr.cycles}`, t('cprBreathsInstruction'));
    }
    if (events.includes('resume')) this.speaker.sayOnce(`cpr:resume:${this.cpr.cycles}`, t('cprResume'));
    this.render(now);
    const wait = Math.min(250, Math.max(16, msUntilNext(this.cpr, Date.now())));
    this.loopTimer = setTimeout(() => this.loop(), wait);
  },

  stopLoop() {
    if (this.loopTimer) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.flashTimer) {
      clearTimeout(this.flashTimer);
      this.flashTimer = null;
    }
  },

  beat() {
    if (this.click) {
      try { this.click.play(); } catch (e) { this.click = null; }
    }
    this.setData({ beatOn: true });
    if (this.flashTimer) clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => this.setData({ beatOn: false }), 140);
  },

  showNotice(text, now) {
    this.noticeUntil = text ? now + NOTICE_MS : 0;
    this.setData({ notice: text });
  },

  render(now) {
    const c = counters(this.cpr, now);
    const breathing = this.cpr.phase === 'breaths';
    const thirtyTwo = this.cpr.mode === '30:2';
    if (this.noticeUntil && now > this.noticeUntil) this.showNotice('', now);
    this.setData({
      breathing,
      big: breathing ? String(c.breathSecondsLeft) : thirtyTwo ? `${c.inCycle}/30` : String(c.total),
      giant: breathing ? String(c.breathSecondsLeft) : thirtyTwo ? String(c.inCycle) : String(c.total),
      giantOf: !breathing && thirtyTwo ? '/ 30' : '',
      sub: breathing ? t('cprBreathsLabel') : t('cprCompressLabel'),
      instructionLines: wrapLines(breathing ? t('cprBreathsInstruction') : t('cprCompressInstruction'), SIDE_TEXT)
        .map((line, i) => ({ key: i, line })),
      elapsed: t('cprElapsed').replace('{t}', formatSeconds(c.elapsedSeconds)),
      hint: breathing ? t('cprHintBreaths') : this.data.view === 'down' ? t('cprFocusHint') : t('cprAskHint'),
    });
  },

  onKeyUp(event) {
    if (this.data.isSetup) {
      if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
        event.preventDefault();
        this.focus = this.focus === 0 ? 1 : 0;
        this.renderSetup();
      } else if (event.code === 'Enter') {
        event.preventDefault();
        this.start(this.focus === 0 ? '30:2' : 'hands-only');
      }
      return;
    }
    // 镜腿上下滑：手动切换简洁 / 完整显示（传感器不可用时的备用方式）。
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      event.preventDefault();
      this.setData({ view: this.data.view === 'down' ? 'up' : 'down' });
      return;
    }
    if (event.code === 'Enter') {
      event.preventDefault();
      if (this.cpr.phase === 'breaths') this.resume();
      else this.askAi();
    }
  },

  tapOption(event) {
    const dataset = (event.currentTarget && event.currentTarget.dataset) || event.target.dataset || {};
    this.start(Number(dataset.index) === 0 ? '30:2' : 'hands-only');
  },
};
</script>

<page>
  <view class="screen">
    <text ink:if="{{ statusBanner }}" class="status">{{ statusBanner }}</text>
    <view ink:if="{{ isSetup }}" class="pane">
      <text class="title">心肺复苏</text>
      <view class="setup">
        <lottie-view class="guide" src="/assets/lottie/cpr-hands.json" autoplay="true" loop="true"></lottie-view>
        <view class="setup-words">
          <text ink:for="{{ questionLines }}" class="question">{{ item.line }}</text>
        </view>
      </view>
      <view class="options">
        <button
          ink:for="{{ options }}"
          class="option {{ item.focused ? 'focused' : '' }}"
          data-index="{{ item.index }}"
          bindtap="tapOption"
        >{{ item.label }} · {{ item.gesture }}</button>
      </view>
      <text class="hint">{{ hint }}</text>
    </view>
    <view ink:elif="{{ view === 'down' && !breathing }}" class="pane focus">
      <view class="ring {{ beatOn ? 'ring-on' : '' }}">
        <text class="giant">{{ giant }}</text>
        <text ink:if="{{ giantOf }}" class="giant-of">{{ giantOf }}</text>
      </view>
      <text class="meta-center">{{ sub }} · {{ rate }} · {{ elapsed }}</text>
      <text ink:if="{{ rhythm }}" class="rhythm">{{ rhythm }}</text>
      <text ink:if="{{ notice }}" class="notice">{{ notice }}</text>
      <text class="hint center">{{ hint }}</text>
    </view>
    <view ink:else class="pane">
      <view class="top">
        <text class="meta">{{ elapsed }}</text>
        <text class="meta">{{ rate }}</text>
      </view>
      <view class="full">
        <view class="figure">
          <lottie-view ink:if="{{ breathing }}" class="guide" src="/assets/lottie/check-breathing.json" autoplay="true" loop="true"></lottie-view>
          <image ink:else class="guide" src="/assets/guides/cpr-push.svg" mode="aspectFit"></image>
        </view>
        <view class="side">
          <view class="counter">
            <view class="dot {{ beatOn ? 'dot-on' : '' }}"></view>
            <text class="big">{{ big }}</text>
            <text class="sub">{{ sub }}</text>
          </view>
          <text ink:for="{{ instructionLines }}" class="instruction-line">{{ item.line }}</text>
        </view>
      </view>
      <text ink:if="{{ rhythm }}" class="rhythm">{{ rhythm }}</text>
      <text ink:if="{{ notice }}" class="notice">{{ notice }}</text>
      <text class="hint">{{ hint }}</text>
    </view>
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
  padding: 0 24px;
  box-sizing: border-box;
}

.pane {
  display: flex;
  flex-direction: column;
}

.focus {
  align-items: center;
}

.title {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 18px;
  font-weight: 700;
  margin-bottom: 8px;
}

.setup, .full {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 12px;
}

.setup-words, .side {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.figure {
  margin-right: 14px;
}

.guide {
  width: 120px;
  height: 120px;
  border: 1px solid rgba(64, 255, 94, 0.4);
  border-radius: 12px;
  margin-right: 14px;
}

.figure .guide {
  margin-right: 0;
}

.question {
  color: #40FF5E;
  font-size: 20px;
  line-height: 28px;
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

.top {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 6px;
}

.meta {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 20px;
}

.counter {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 4px;
}

.dot {
  width: 14px;
  height: 14px;
  border-radius: 7px;
  border: 2px solid rgba(64, 255, 94, 0.4);
  margin-right: 10px;
  transition: transform 90ms ease-out;
}

.dot-on {
  background-color: #40FF5E;
  border: 2px solid #40FF5E;
  transform: scale(1.4);
}

.big {
  color: #40FF5E;
  font-size: 52px;
  line-height: 58px;
  font-weight: 700;
  margin-right: 10px;
}

.sub {
  color: #40FF5E;
  font-size: 20px;
  line-height: 26px;
}

.instruction-line {
  color: rgba(64, 255, 94, 0.6);
  font-size: 16px;
  line-height: 22px;
}

.ring {
  width: 150px;
  height: 150px;
  border-radius: 75px;
  border: 3px solid rgba(64, 255, 94, 0.4);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
  transition: transform 100ms ease-out;
}

.ring-on {
  border: 5px solid #40FF5E;
  background-color: rgba(64, 255, 94, 0.08);
  transform: scale(1.06);
}

.giant {
  color: #40FF5E;
  font-size: 64px;
  line-height: 70px;
  font-weight: 700;
}

.giant-of {
  color: rgba(64, 255, 94, 0.6);
  font-size: 18px;
  line-height: 22px;
}

.meta-center {
  color: rgba(64, 255, 94, 0.6);
  font-size: 16px;
  line-height: 22px;
  margin-bottom: 4px;
}

.rhythm {
  color: #40FF5E;
  font-size: 14px;
  line-height: 20px;
  border: 1px dashed rgba(64, 255, 94, 0.6);
  border-radius: 6px;
  padding: 0 6px;
  margin-bottom: 6px;
}

.notice {
  color: #40FF5E;
  font-size: 16px;
  line-height: 22px;
  border: 1px solid #40FF5E;
  border-radius: 8px;
  padding: 4px 8px;
  margin-bottom: 8px;
}

.hint {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 20px;
}

.center {
  text-align: center;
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
