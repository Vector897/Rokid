<script def>
{
  "navigationBarTitleText": "急救助手"
}
</script>

<script setup>
import wx from 'wx';
import { t } from '../../lib/strings.zh-CN.js';
import { routeFor } from '../../flows/index.js';

export default {
  data: {
    title: t('appTitle'),
    callFirst: t('callFirst'),
    disclaimer: t('disclaimer'),
    goodSamaritan: t('goodSamaritan'),
    startHint: t('startHint'),
  },

  start() {
    wx.navigateTo({ url: routeFor('triage') });
  },

  onKeyUp(event) {
    if (event.code === 'Enter') {
      event.preventDefault();
      this.start();
    }
  },
};
</script>

<page>
  <view class="container" bindtap="start">
    <text class="title">{{ title }}</text>
    <text class="alert">{{ callFirst }}</text>
    <text class="hint">{{ startHint }}</text>
    <text class="note">{{ disclaimer }}</text>
    <text class="note">{{ goodSamaritan }}</text>
  </view>
</page>

<style>
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
}

.title {
  color: #40FF5E;
  font-size: 28px;
  line-height: 32px;
  margin-bottom: 16px;
}

.alert {
  color: #40FF5E;
  font-size: 22px;
  line-height: 28px;
  margin-bottom: 12px;
}

.hint {
  color: rgba(64, 255, 94, 0.72);
  font-size: 16px;
  line-height: 22px;
  margin-bottom: 16px;
}

.note {
  color: rgba(64, 255, 94, 0.48);
  font-size: 12px;
  line-height: 18px;
}
</style>
