<script def>
{
  "navigationBarTitleText": "急救记录"
}
</script>

<script setup>
import { t } from '../../lib/strings.zh-CN.js';
import { createTimeline, summaryLines } from '../../lib/timeline.js';
import { readTimeline, clearTimeline, recordCount, photoCount } from '../../lib/record.js';
import { createListener } from '../../lib/voice-commands.js';
import { createNotifier } from '../../lib/notify.js';
import { locateAddress, cachedAddress } from '../../lib/location.js';

const ROWS = 5;

export default {
  data: {
    title: t('summaryTitle'),
    header: '',
    lines: [],
    hint: '',
    popup: null,
    action: 'send',
  },

  onLoad() {
    this.listener = createListener();
    this.notifier = createNotifier((popup) => {
      if (!this.unloaded) this.setData({ popup });
    });
    void locateAddress();
  },

  onShow() {
    this.confirming = false;
    this.offset = null;
    this.refresh();
    this.listener.start((cmd) => this.onVoice(cmd));
  },

  onHide() {
    this.listener.stop();
  },

  onUnload() {
    this.unloaded = true;
    this.listener.stop();
    this.notifier.stop();
  },

  onVoice(cmd) {
    if (cmd === 'notify' || cmd === 'next' || cmd === 'yes') this.send();
    else if (cmd === 'callFamily') this.notifier.callFamily();
  },

  send() {
    this.notifier.sendReport({ records: recordCount(), photos: photoCount(), address: cachedAddress() });
  },

  refresh() {
    const timeline = readTimeline() || createTimeline();
    const { header, lines } = summaryLines(timeline, Date.now());
    this.allLines = lines;
    const maxOffset = Math.max(0, lines.length - ROWS);
    if (this.offset === null || this.offset > maxOffset) this.offset = maxOffset;
    const hint = this.confirming
      ? t('summaryConfirmClear')
      : '上下：翻页 / 切换　确认：执行　说"通知家人"也可以';
    this.setData({
      header,
      lines: lines.slice(this.offset, this.offset + ROWS).map((text, i) => ({ key: this.offset + i, text })),
      hint,
    });
  },

  // 上下滑：翻到顶或底后切换下方按钮（发送给家人 / 清空记录）。
  onKeyUp(event) {
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      event.preventDefault();
      this.confirming = false;
      const maxOffset = Math.max(0, this.allLines.length - ROWS);
      const delta = event.code === 'ArrowDown' ? ROWS : -ROWS;
      const next = Math.min(maxOffset, Math.max(0, this.offset + delta));
      if (next === this.offset) this.setData({ action: this.data.action === 'send' ? 'clear' : 'send' });
      this.offset = next;
      this.refresh();
    } else if (event.code === 'Enter') {
      event.preventDefault();
      if (this.data.action === 'send') {
        this.send();
        return;
      }
      if (this.confirming) {
        clearTimeline();
        this.confirming = false;
        this.offset = null;
        this.setData({ action: 'send' });
      } else if (this.allLines.length > 0) {
        this.confirming = true;
      }
      this.refresh();
    }
  },
};
</script>

<page>
  <view class="screen">
    <view class="top">
      <text class="title">{{ title }}</text>
      <text class="header">{{ header }}</text>
    </view>
    <view class="lines">
      <text ink:for="{{ lines }}" class="line">{{ item.text }}</text>
    </view>
    <view class="actions">
      <view class="action {{ action === 'send' ? 'focused' : '' }}" bindtap="send">
        <text class="action-label">发送给家人</text>
      </view>
      <view class="action {{ action === 'clear' ? 'focused' : '' }}">
        <text class="action-label">清空记录</text>
      </view>
    </view>
    <text class="hint">{{ hint }}</text>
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
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 8px;
}

.title {
  color: #40FF5E;
  font-size: 20px;
  line-height: 26px;
  font-weight: 700;
}

.header {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 20px;
}

.lines {
  display: flex;
  flex-direction: column;
  border-left: 2px solid rgba(64, 255, 94, 0.4);
  padding-left: 10px;
  margin-bottom: 10px;
}

.line {
  color: #40FF5E;
  font-size: 15px;
  line-height: 24px;
}

.actions {
  display: flex;
  flex-direction: row;
  margin-bottom: 8px;
}

.action {
  border: 1px solid rgba(64, 255, 94, 0.4);
  border-radius: 14px;
  padding: 3px 14px;
  margin-right: 12px;
}

.action.focused {
  border: 2px solid #40FF5E;
  background-color: rgba(64, 255, 94, 0.08);
}

.action-label {
  color: #40FF5E;
  font-size: 16px;
  line-height: 22px;
}

.hint {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 20px;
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
