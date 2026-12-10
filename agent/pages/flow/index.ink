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
import { record } from '../../lib/record.js';
import { watchDeviceStatus } from '../../lib/device-status.js';
import { powerPolicy } from '../../lib/power.js';

export default {
  data: {
    title: '',
    progress: '',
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
    this.stopTimer();
    this.stopStatus();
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

  onVoice(cmd) {
    if (this.data.missing) return;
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
    this.setData({
      title: v.title,
      progress: v.progress,
      text: v.text,
      lines: v.lines.map((line, i) => ({ key: i, line })),
      hint: v.hint,
      options: v.options,
      hasOptions: v.options.length > 0,
      isTimer: v.kind === 'timer',
    });
    const step = currentStep(this.flow, this.state);
    this.speaker.sayOnce(`${this.flow.id}:${this.state.current}:${this.state.history.length}`, spokenText(step));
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
    <view class="step">
      <text ink:for="{{ lines }}" class="step-line">{{ item.line }}</text>
    </view>
    <text ink:if="{{ isTimer }}" class="timer">{{ remaining }}</text>
    <view ink:if="{{ hasOptions }}" class="options">
      <button
        ink:for="{{ options }}"
        class="option {{ item.focused ? 'focused' : '' }}"
        data-index="{{ index }}"
        catchtap="tapOption"
      >{{ item.label }}</button>
    </view>
    <text ink:if="{{ notice }}" class="notice">{{ notice }}</text>
    <text class="hint">{{ hint }}</text>
  </view>
</page>

<style>
.screen {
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
  margin-bottom: 10px;
}

.title {
  color: rgba(64, 255, 94, 0.48);
  font-size: 14px;
  line-height: 18px;
}

.progress {
  color: rgba(64, 255, 94, 0.72);
  font-size: 14px;
  line-height: 18px;
}

.step {
  display: flex;
  flex-direction: column;
  margin-bottom: 14px;
}

.step-line {
  color: #40FF5E;
  font-size: 22px;
  line-height: 30px;
}

.timer {
  color: #40FF5E;
  font-size: 40px;
  line-height: 44px;
  margin-bottom: 12px;
}

.options {
  display: flex;
  flex-direction: row;
  margin-bottom: 14px;
}

.option {
  color: rgba(64, 255, 94, 0.72);
  border: 1px solid rgba(64, 255, 94, 0.48);
  border-radius: 10px;
  width: 96px;
  line-height: 36px;
  font-size: 20px;
  text-align: center;
  margin-right: 16px;
}

.option.focused {
  color: #40FF5E;
  border: 2px solid #40FF5E;
  background-color: rgba(64, 255, 94, 0.12);
}

.notice {
  color: #40FF5E;
  font-size: 16px;
  line-height: 22px;
  margin-bottom: 8px;
}

.hint {
  color: rgba(64, 255, 94, 0.48);
  font-size: 14px;
  line-height: 20px;
}

.status {
  color: #40FF5E;
  font-size: 14px;
  line-height: 20px;
  border: 1px solid rgba(64, 255, 94, 0.48);
  border-radius: 6px;
  padding: 2px 6px;
  margin-bottom: 6px;
}
</style>
