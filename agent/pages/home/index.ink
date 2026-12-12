<script def>
{
  "navigationBarTitleText": "急救助手"
}
</script>

<script setup>
import wx from 'wx';
import { t } from '../../lib/strings.zh-CN.js';
import { routeFor } from '../../flows/index.js';
import { HOME_ITEMS, availableItems, moveFocus } from '../../lib/menu.js';
import { guideOf } from '../../lib/guides.js';
import { watchDeviceStatus } from '../../lib/device-status.js';
import { powerPolicy } from '../../lib/power.js';

export default {
  data: {
    title: t('appTitle'),
    callFirst: t('callFirst'),
    disclaimer: t('disclaimer'),
    goodSamaritan: t('goodSamaritan'),
    unreviewed: t('unreviewed'),
    heroes: [],
    pills: [],
    statusBanner: '',
  },

  onLoad() {
    this.items = availableItems(HOME_ITEMS, routeFor);
    this.focus = 0;
    this.render();
  },

  onShow() {
    this.status = watchDeviceStatus((s) => {
      const banner = powerPolicy(s).banner;
      if (banner !== this.data.statusBanner) this.setData({ statusBanner: banner });
    });
  },

  onHide() {
    if (this.status) this.status.stop();
    this.status = null;
  },

  onUnload() {
    this.onHide();
  },

  onNetworkStatus(event) {
    if (this.status) this.status.setOnline(event.online);
  },

  render() {
    const rows = this.items.map((item, index) => ({
      index,
      label: item.label,
      sub: item.sub || '',
      icon: item.icon ? guideOf(item.icon).src : '',
      lottie: item.icon ? guideOf(item.icon).lottie : '',
      focused: index === this.focus,
      hero: item.hero,
    }));
    this.setData({ heroes: rows.filter((r) => r.hero), pills: rows.filter((r) => !r.hero) });
  },

  open(index) {
    const item = this.items[index];
    if (item) wx.navigateTo({ url: item.url });
  },

  onKeyUp(event) {
    if (event.code === 'ArrowDown' || event.code === 'ArrowUp') {
      event.preventDefault();
      this.focus = moveFocus(this.focus, event.code === 'ArrowDown' ? 1 : -1, this.items.length);
      this.render();
    } else if (event.code === 'Enter') {
      event.preventDefault();
      this.open(this.focus);
    }
  },

  tapRow(event) {
    const dataset = (event.currentTarget && event.currentTarget.dataset) || event.target.dataset || {};
    this.open(Number(dataset.index));
  },
};
</script>

<page>
  <view class="container">
    <text ink:if="{{ statusBanner }}" class="status">{{ statusBanner }}</text>
    <view class="header">
      <text class="title">{{ title }}</text>
      <text class="alert">{{ callFirst }}</text>
    </view>
    <view class="heroes">
      <view
        ink:for="{{ heroes }}"
        class="hero {{ item.focused ? 'focused' : '' }}"
        data-index="{{ item.index }}"
        bindtap="tapRow"
      >
        <lottie-view ink:if="{{ item.focused && item.lottie }}" class="hero-icon" src="{{ item.lottie }}" autoplay="true" loop="true"></lottie-view>
        <image ink:else class="hero-icon" src="{{ item.icon }}" mode="aspectFit"></image>
        <text class="hero-label">{{ item.label }}</text>
        <text class="hero-sub">{{ item.sub }}</text>
      </view>
    </view>
    <view class="pills">
      <view
        ink:for="{{ pills }}"
        class="pill {{ item.focused ? 'focused' : '' }}"
        data-index="{{ item.index }}"
        bindtap="tapRow"
      >
        <text class="pill-label">{{ item.label }}</text>
      </view>
    </view>
    <text class="note">{{ disclaimer }}，{{ unreviewed }}</text>
    <text class="note">{{ goodSamaritan }}</text>
  </view>
</page>

<style>
.container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: 100vh;
  padding: 0 20px;
  box-sizing: border-box;
}

.header {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  margin-bottom: 10px;
}

.title {
  color: #40FF5E;
  font-size: 24px;
  line-height: 28px;
  font-weight: 700;
  margin-right: 12px;
}

.alert {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 18px;
}

.heroes {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 10px;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 136px;
  padding: 8px 0 6px 0;
  border: 1px solid rgba(64, 255, 94, 0.4);
  border-radius: 12px;
  transition: transform 160ms ease-out;
}

.hero.focused {
  border: 2px solid #40FF5E;
  background-color: rgba(64, 255, 94, 0.08);
  transform: scale(1.04);
}

.hero-icon {
  width: 64px;
  height: 64px;
  margin-bottom: 4px;
}

.hero-label {
  color: #40FF5E;
  font-size: 18px;
  line-height: 24px;
  font-weight: 700;
}

.hero-sub {
  color: rgba(64, 255, 94, 0.6);
  font-size: 14px;
  line-height: 18px;
}

.pills {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 10px;
}

.pill {
  width: 136px;
  border: 1px solid rgba(64, 255, 94, 0.4);
  border-radius: 16px;
  padding: 4px 0;
  display: flex;
  flex-direction: row;
  justify-content: center;
}

.pill.focused {
  border: 2px solid #40FF5E;
  background-color: rgba(64, 255, 94, 0.08);
}

.pill-label {
  color: #40FF5E;
  font-size: 16px;
  line-height: 22px;
}

.note {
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
</style>
