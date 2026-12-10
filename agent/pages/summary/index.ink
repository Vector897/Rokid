<script def>
{
  "navigationBarTitleText": "急救记录"
}
</script>

<script setup>
import { t } from '../../lib/strings.zh-CN.js';
import { createTimeline, summaryLines } from '../../lib/timeline.js';
import { readTimeline, clearTimeline } from '../../lib/record.js';

const ROWS = 6;

export default {
  data: {
    title: t('summaryTitle'),
    header: '',
    lines: [],
    hint: '',
  },

  onShow() {
    this.confirming = false;
    this.offset = null;
    this.refresh();
  },

  refresh() {
    const timeline = readTimeline() || createTimeline();
    const { header, lines } = summaryLines(timeline, Date.now());
    this.allLines = lines;
    const maxOffset = Math.max(0, lines.length - ROWS);
    if (this.offset === null || this.offset > maxOffset) this.offset = maxOffset;
    this.setData({
      header,
      lines: lines.slice(this.offset, this.offset + ROWS).map((text, i) => ({ key: this.offset + i, text })),
      hint: this.confirming ? t('summaryConfirmClear') : t('summaryHint'),
    });
  },

  onKeyUp(event) {
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      event.preventDefault();
      this.confirming = false;
      const maxOffset = Math.max(0, this.allLines.length - ROWS);
      const delta = event.code === 'ArrowDown' ? ROWS : -ROWS;
      this.offset = Math.min(maxOffset, Math.max(0, this.offset + delta));
      this.refresh();
    } else if (event.code === 'Enter') {
      event.preventDefault();
      if (this.confirming) {
        clearTimeline();
        this.confirming = false;
        this.offset = null;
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
    <text class="title">{{ title }}</text>
    <text class="header">{{ header }}</text>
    <view class="lines">
      <text ink:for="{{ lines }}" class="line">{{ item.text }}</text>
    </view>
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

.title {
  color: #40FF5E;
  font-size: 20px;
  line-height: 26px;
}

.header {
  color: rgba(64, 255, 94, 0.48);
  font-size: 12px;
  line-height: 16px;
  margin-bottom: 8px;
}

.lines {
  display: flex;
  flex-direction: column;
  margin-bottom: 8px;
}

.line {
  color: rgba(64, 255, 94, 0.72);
  font-size: 14px;
  line-height: 22px;
}

.hint {
  color: rgba(64, 255, 94, 0.48);
  font-size: 12px;
  line-height: 16px;
}
</style>
