# 福见榕城 · 手机端 H5 Demo V1.1

智能工程学院冬至主题数字文化互动项目。V1.1 已调整为手机端分页面应用，底部固定五栏导航：**首页、识福、福文化、我的五福、我的**。不再使用一整页向下滚动的长版布局。

## 本次更新

- 手机优先布局，适配窄屏、刘海屏与底部安全区。
- 固定底部导航，五个功能独立切换。
- 首页精简为品牌主视觉、识福入口和五福快捷入口。
- 识福页独立展示摄像头、主题选择、图片上传和演示识别。
- 识别结果独立成页，保留 GSAP、tsParticles、Lottie 动效。
- 福文化拆分为五福列表和单独详情页。
- 我的五福独立展示收集进度，支持导出纪念卡。
- 我的页面放置活动玩法、实体福卡预览和识别服务状态。
- 支持静态托管的本地模拟识别；真实豆包识别通过服务端 API 代理，API Key 不放在前端。
- 增加 Vercel Serverless API，支持从 GitHub 仓库一键部署前端与识别接口。
- 增加 GitHub Pages 自动部署工作流。GitHub Pages 仅托管静态前端，默认走演示识别模式。

## 技术栈

- React + Vite + TypeScript
- `qr-scanner`：摄像头读取实体福卡主题二维码
- `qrcode.react`：生成实体福卡主题二维码
- GSAP：识别成功与页面动效
- tsParticles：暖金粒子背景
- Lottie Web：识别成功光环动画
- html2canvas：生成冬至纪念卡
- Express：本地开发 API 代理
- Vercel Functions：线上豆包视觉识别接口
- LocalStorage：本机保存已收集福印

## 本地运行

建议 Node.js 20 或更新版本。

```bash
npm install
cp .env.example .env
npm run dev
```

打开 `http://localhost:5173`。Vite 在 5173 端口，Express API 在 8787 端口。

Windows PowerShell 复制环境文件：

```powershell
Copy-Item .env.example .env
```

默认 `MOCK_AI=true`，无需 API Key 即可体验页面、主题二维码、识别动效和五福收集。

## 豆包视觉 API

在火山方舟创建支持图片理解的视觉模型或推理接入点，在本地 `.env` 或线上部署环境中配置：

```env
ARK_API_KEY=你的火山方舟API_KEY
ARK_MODEL=你的视觉模型ID或Endpoint_ID
ARK_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
MOCK_AI=false
```

前端只调用 `/api/recognize`，密钥只存在服务端。视觉模型收到卡片图片后，被要求判断卡片中央手写内容是否为汉字“福”；卡片主题由右下角二维码确定，两者相互独立。

**不要把 API Key 写入 `VITE_` 开头的变量，也不要提交 `.env` 到 GitHub。** 豆包是否有免费额度取决于账号、模型和当期计费政策，正式活动前应先确认价格与免费额度。

## 发布到 GitHub Pages（静态演示版）

GitHub Pages 只托管静态文件，不能直接运行 Express 或保护豆包 API Key。当前项目已提供 `.github/workflows/deploy-pages.yml`：

1. 在 GitHub 新建一个仓库，例如 `fujian-fu-demo`。
2. 将本项目所有文件推送到仓库的 `main` 分支。
3. 打开仓库 `Settings → Pages`。
4. 在 `Build and deployment` 中选择 `GitHub Actions`。
5. 等待 Actions 中 `Deploy mobile demo to GitHub Pages` 成功。
6. GitHub 会生成一个公开 HTTPS 页面地址，可复制给老师并制作二维码。

GitHub Pages 地址可以使用完整手机界面和模拟识别流程；由于 Pages 没有后端，若未单独配置 API 服务，识别会自动退回演示模式。

## 推荐：通过 GitHub + Vercel 发布正式体验版

如果需要真正调用豆包 API，推荐把 GitHub 仓库连接到 Vercel。项目已提供 `vercel.json` 和 `api/` 下的 Serverless Functions：

1. 把项目推送到 GitHub。
2. 登录 Vercel，选择 `Add New → Project`，导入该 GitHub 仓库。
3. Framework Preset 选择 Vite（通常会自动识别），Build Command 为 `npm run build`，Output Directory 为 `dist`。
4. 在 Vercel 项目 `Settings → Environment Variables` 添加：
   - `ARK_API_KEY`：火山方舟 API Key
   - `ARK_MODEL`：视觉模型 ID 或 Endpoint ID
   - `ARK_BASE_URL`：`https://ark.cn-beijing.volces.com/api/v3`
   - `MOCK_AI`：先设为 `true` 测试，确认后再改为 `false`
5. 重新部署，获得 Vercel 提供的 HTTPS 访问地址。
6. 用这个正式访问地址生成二维码，老师用手机微信或浏览器扫码即可打开。

Vercel 与 GitHub 关联后，后续每次向 `main` 推送代码都可以自动重新部署。正式活动建议使用 Vercel 线上地址作为二维码目标，而不是 GitHub 仓库地址。

如果选择 GitHub Pages 前端 + Vercel 独立 API，需要在前端构建环境设置 `VITE_API_BASE_URL` 为 Vercel API 所在域名，并在 Vercel 环境变量设置 `CORS_ORIGIN` 为 GitHub Pages 的完整 Origin。更省事的方式是直接将整个项目部署到 Vercel。

## 手机摄像头要求

浏览器摄像头需要 HTTPS 和用户授权。电脑本机 `localhost` 是开发例外。正式测试请使用 HTTPS 线上链接，并分别测试 iOS Safari、Android Chrome、微信内置浏览器及校园网。

## 实体福卡

在“我的 → 实体福卡预览”切换五种主题并打印。二维码格式：

`FUJIAN_FU_CARD:FU-01`

主题码只负责识别五种文化主题；AI 视觉模型负责判断中央手写内容是否为“福”。建议实体卡 A5 竖版、哑光纸、留足手写区域，二维码放在右下角。

## 项目结构

```text
fujian-fu-demo/
├─ api/
│  ├─ health.js              # Vercel API 状态
│  └─ recognize.js           # Vercel 豆包视觉识别代理
├─ server/index.js           # 本地 Express API
├─ src/App.tsx               # 手机端分页面与交互
├─ src/styles.css            # 暖冬视觉与手机端布局
├─ src/data/themes.ts        # 五福文化内容与主题码
├─ src/lib/api.ts            # 识别 API 与静态站点模拟回退
├─ .github/workflows/        # GitHub Pages 自动部署
├─ .env.example              # 本地环境配置模板
└─ vercel.json               # Vercel 部署配置
```

## 当前边界

- 静态 GitHub Pages 模式使用模拟识别，不代表真实 AI 识别准确率。
- 真实识别结果依赖所配置的视觉模型、图片质量和书写方式，需用活动现场实际福卡验收。
- 五福收集记录保存在当前设备浏览器 LocalStorage，不同手机之间不自动同步。
- Vercel 视觉 API 有调用费用与平台额度限制，需在活动前确认。

## 独立界面预览

项目根目录的 `preview.html` 是无需安装依赖即可打开的静态交互预览，用来先看手机底部导航和各页面布局。它用于 UI 预览，摄像头、二维码识别和豆包 API 以 React 正式 Demo 为准。
