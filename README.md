# 急救助手（Rokid Glasses）

运行在 Rokid Glasses 上的急救和速成技能分步指导应用，基于 AIUI（Ink + JavaScript）。

> 本应用不能替代急救培训和急救人员。紧急情况请先拨打 120。

## 环境要求
- Node.js 20 或更高
- AIX 命令行工具：`npm install -g @yodaos-pkg/aix-cli`
- 上真机时还需要：ADB、开启了开发者模式的 Rokid Glasses

## 使用
```bash
npm test           # 单元测试
npm run check      # 静态检查
npm run preview    # 在浏览器里预览
npm run install:glasses   # 通过 ADB 安装到眼镜
```
