<script def>
{
  "navigationBarTitleText": "急救助手"
}
</script>

<script setup>
import wx from 'wx';
import { t } from '../../lib/strings.zh-CN.js';
import { routeFor } from '../../flows/index.js';
import { CATALOG, GROUP_LABELS, availableItems, moveFocus, visibleWindow } from '../../lib/menu.js';
import { watchDeviceStatus } from '../../lib/device-status.js';
import { powerPolicy } from '../../lib/power.js';

const PAGE_SIZE = 4;

export default {
  data: {
    title: t('appTitle'),
    callFirst: t('callFirst'),
    disclaimer: t('disclaimer'),
    goodSamaritan: t('goodSamaritan'),
    unreviewed: t('unreviewed'),
    menuHint: t('menuHint'),
    rows: [],
    pageInfo: '',
    statusBanner: '',
  },

  onLoad() {
    this.items = availableItems(CATALOG, routeFor);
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
    const { rows } = visibleWindow(this.items, this.focus, PAGE_SIZE);
    const pages = Math.ceil(this.items.length / PAGE_SIZE);
    this.setData({
      rows: rows.map((r) => ({ index: r.index, label: r.label, tag: GROUP_LABELS[r.group], focused: r.focused })),
      pageInfo: pages > 1 ? `${Math.floor(this.focus / PAGE_SIZE) + 1}/${pages}` : '',
    });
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
    <view class="menu">
      <view
        ink:for="{{ rows }}"
        class="row {{ item.focused ? 'focused' : '' }}"
        data-index="{{ item.index }}"
        bindtap="tapRow"
      >
        <text class="tag">{{ item.tag }}</text>
        <text class="label">{{ item.label }}</text>
      </view>
    </view>
    <view class="footer">
      <text class="hint">{{ menuHint }}</text>
      <text class="hint">{{ pageInfo }}</text>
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
  padding: 0 28px;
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
  font-size: 22px;
  line-height: 26px;
  margin-right: 12px;
}

.alert {
  color: rgba(64, 255, 94, 0.72);
  font-size: 14px;
  line-height: 18px;
}

.menu {
  display: flex;
  flex-direction: column;
  margin-bottom: 8px;
}

.row {
  display: flex;
  flex-direction: row;
  align-items: center;
  border: 1px solid rgba(64, 255, 94, 0.24);
  border-radius: 8px;
  padding: 6px 10px;
  margin-bottom: 6px;
}

.row.focused {
  border: 2px solid #40FF5E;
  background-color: rgba(64, 255, 94, 0.12);
}

.tag {
  color: rgba(64, 255, 94, 0.48);
  font-size: 14px;
  line-height: 20px;
  margin-right: 10px;
}

.label {
  color: #40FF5E;
  font-size: 18px;
  line-height: 24px;
}

.footer {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 4px;
}

.hint {
  color: rgba(64, 255, 94, 0.48);
  font-size: 14px;
  line-height: 20px;
}

.note {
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
