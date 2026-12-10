<script def>
{
  "navigationBarTitleText": "心肺复苏"
}
</script>

<script setup>
import { Sound } from 'audio';
import wx from 'wx';
import { createListener } from '../../lib/voice-commands.js';
import { record } from '../../lib/record.js';
import { wrapLines, CPR_TEXT } from '../../lib/typeset.js';
import { watchDeviceStatus } from '../../lib/device-status.js';
import { powerPolicy } from '../../lib/power.js';
import { t } from '../../lib/strings.zh-CN.js';
import { formatSeconds } from '../../lib/flow-view.js';
import { createSpeaker } from '../../lib/speech.js';
import { RATE_PER_MIN, createCpr, advance, resumeNow, msUntilNext, counters } from '../../lib/metronome.js';

const NOTICE_MS = 5000;

export default {
  data: {
    stage: 'setup',
    isSetup: true,
    question: t('cprTrainedQuestion'),
    options: [],
    big: '',
    sub: '',
    instruction: '',
    instructionLines: [],
    elapsed: '',
    rate: '',
    notice: '',
    beatOn: false,
    hint: '',
    statusBanner: '',
  },

  onLoad() {
    this.speaker = createSpeaker();
    this.listener = createListener();
    this.speaker.sayOnce('cpr:setup', t('cprTrainedQuestion'));
    this.focus = 0;
    this.renderSetup();
  },

  onHide() {
    this.stopLoop();
    this.stopStatus();
  },

  onShow() {
    if (this.cpr && !this.loopTimer) this.loop();
    this.status = watchDeviceStatus((s) => this.applyStatus(s));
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
    if ((cmd === 'next' || cmd === 'yes') && this.cpr.phase === 'breaths') {
      this.stopLoop();
      this.cpr = resumeNow(this.cpr, Date.now());
      this.speaker.sayOnce(`cpr:resume:${this.cpr.cycles}`, t('cprResume'));
      this.loop();
    }
  },

  onUnload() {
    if (this.cpr) record(t('cprLogStop').replace('{n}', this.cpr.totalCompressions));
    this.stopLoop();
    this.stopStatus();
    if (this.click) {
      try { this.click.destroy(); } catch (e) { /* ignore */ }
      this.click = null;
    }
  },

  renderSetup() {
    this.setData({
      isSetup: true,
      options: [t('yes'), t('no')].map((label, i) => ({ label, index: i, focused: this.focus === i })),
      hint: t('hintQuestion'),
    });
  },

  start(mode) {
    try {
      this.click = new Sound('/assets/click.wav');
    } catch (e) {
      this.click = null;
    }
    this.cpr = createCpr(mode, Date.now());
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
    this.flashTimer = setTimeout(() => this.setData({ beatOn: false }), 120);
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
      big: breathing ? String(c.breathSecondsLeft) : thirtyTwo ? `${c.inCycle}/30` : String(c.total),
      sub: breathing ? t('cprBreathsLabel') : t('cprCompressLabel'),
      instructionLines: wrapLines(breathing ? t('cprBreathsInstruction') : t('cprCompressInstruction'), CPR_TEXT)
        .map((line, i) => ({ key: i, line })),
      elapsed: t('cprElapsed').replace('{t}', formatSeconds(c.elapsedSeconds)),
      hint: breathing ? t('cprHintBreaths') : t('cprHintRun'),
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
    if (event.code === 'Enter') {
      event.preventDefault();
      if (this.cpr.phase === 'breaths') {
        this.stopLoop();
        this.cpr = resumeNow(this.cpr, Date.now());
        this.speaker.sayOnce(`cpr:resume:${this.cpr.cycles}`, t('cprResume'));
        this.loop();
      }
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
      <text class="question">{{ question }}</text>
      <view class="options">
        <button
          ink:for="{{ options }}"
          class="option {{ item.focused ? 'focused' : '' }}"
          data-index="{{ item.index }}"
          bindtap="tapOption"
        >{{ item.label }}</button>
      </view>
      <text class="hint">{{ hint }}</text>
    </view>
    <view ink:else class="pane">
      <view class="top">
        <text class="meta">{{ elapsed }}</text>
        <text class="meta">{{ rate }}</text>
      </view>
      <view class="counter">
        <text class="big {{ beatOn ? 'pulse' : '' }}">{{ big }}</text>
        <text class="sub">{{ sub }}</text>
      </view>
      <view class="instruction">
        <text ink:for="{{ instructionLines }}" class="instruction-line">{{ item.line }}</text>
      </view>
      <text ink:if="{{ notice }}" class="notice">{{ notice }}</text>
      <text class="hint">{{ hint }}</text>
    </view>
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

.pane {
  display: flex;
  flex-direction: column;
}

.title {
  color: rgba(64, 255, 94, 0.48);
  font-size: 14px;
  line-height: 18px;
  margin-bottom: 10px;
}

.question {
  color: #40FF5E;
  font-size: 22px;
  line-height: 30px;
  margin-bottom: 14px;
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

.top {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 6px;
}

.meta {
  color: rgba(64, 255, 94, 0.48);
  font-size: 14px;
  line-height: 20px;
}

.counter {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  margin-bottom: 8px;
}

.big {
  color: rgba(64, 255, 94, 0.72);
  font-size: 64px;
  line-height: 70px;
  margin-right: 14px;
}

.big.pulse {
  color: #40FF5E;
}

.sub {
  color: #40FF5E;
  font-size: 22px;
  line-height: 28px;
}

.instruction {
  display: flex;
  flex-direction: column;
  margin-bottom: 8px;
}

.instruction-line {
  color: rgba(64, 255, 94, 0.72);
  font-size: 16px;
  line-height: 22px;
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
