// 语音急救问答的连接配置模板。复制为 configuration.local.js 填写本机地址和口令后再打包；
// configuration.local.js 不提交到 Git。
// 不要在这里填写声网证书或任何大模型、语音合成的密钥：它们只放在 server/.env.shengwang。
export default {
  // 'shengwang'：中文界面，声网 Cloud。
  provider: 'shengwang',
  name: '急救问答',
  // 电脑在局域网里的地址，眼镜和电脑要连同一个 Wi-Fi。
  backendURL: 'http://YOUR_LAN_SERVER_IP:8787',
  localTools: false,
  // 定位失败时显示的地址（演示用，留空则显示"定位失败"）。
  demoAddress: '',
  photoFirstTrial: false,
  cameraCapture: 'ink-camera',
  // 眼镜回声消除不好时改成 'half-duplex'。
  microphoneMode: 'full-duplex',
  async authorization() {
    // 和 server/.env.shengwang 里的 BACKEND_API_TOKEN 一致。
    return 'Bearer REPLACE_WITH_BACKEND_API_TOKEN';
  },
};
