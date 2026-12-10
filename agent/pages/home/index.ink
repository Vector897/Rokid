<script def>
{
  "navigationBarTitleText": "急救助手"
}
</script>

<script setup>
import { t } from '../../lib/strings.zh-CN.js';

export default {
  data: {
    title: t('appTitle'),
    callFirst: t('callFirst'),
    disclaimer: t('disclaimer'),
    goodSamaritan: t('goodSamaritan'),
  },
};
</script>

<page>
  <view class="container">
    <text class="title">{{ title }}</text>
    <text class="alert">{{ callFirst }}</text>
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
  margin-bottom: 16px;
}

.note {
  color: #40FF5E;
  opacity: 0.7;
  font-size: 14px;
  line-height: 20px;
}
</style>
