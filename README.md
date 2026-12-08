# 福见榕城 · 手机端 AI 识福 H5 V1.2

智能工程学院冬至主题数字文化互动项目。当前版本已移除所有模拟识别与演示模式，正式识别统一调用阿里云百炼 Qwen-VL-OCR。只有服务端真实 OCR 结果包含汉字「福」时，系统才会随机发放一枚尚未收集的福印。

## V1.2 更新

- 移除本地模拟识别、演示按钮和演示状态。
- 相机改为 `getUserMedia` 直接调用手机后置摄像头，不再依赖扫描主题二维码。
- 扫描框区域直接裁切后发送 OCR，减少卡片标题、边缘文字造成的误识别。
- 识别成功后随机发放一枚尚未收集的福印；五枚收齐后再次识别仍会随机展示一枚，但不会重复增加进度。
- 扫描识别动效定位在取景框容器正中央，扫描光束也限制在框内。
- 修正右上角状态点与扫描按钮的尺寸、间距和垂直对齐。
- 「我的五福」移除五个主题卡片，只保留五枚印章槽位、收集进度和纪念卡。
- 实体福卡改为通用手写卡，不再需要主题二维码。
- API Key 仅保存在服务端环境变量。

## 技术栈

- React + Vite + TypeScript
- `getUserMedia`：手机摄像头
- Canvas：扫描框图像裁切与上传图片压缩
- Qwen-VL-OCR：手写福字文字识别
- 千问 OpenAI 兼容 API：服务端 OCR 调用
- GSAP：识别成功动效
- tsParticles：暖金粒子
- Lottie Web：福印动画
- html2canvas：纪念卡导出
- Express：本地 API 服务
- Vercel Functions：线上 API
- LocalStorage：当前设备保存五福收集进度

## Qwen-VL-OCR 接口

使用截图中的千问 OpenAI 兼容 API：

- 模型：`qwen-vl-ocr-2025-11-20`
- Base URL：`https://maas.qianwenapi.com/compatible-mode/v1`
- 请求路径：`/chat/completions`
- API 官方文档：[Qwen-OCR API Reference](https://www.alibabacloud.com/help/en/model-studio/qwen-vl-ocr-api-reference.md)
- 模型说明：[Text extraction (Qwen-OCR)](https://www.alibabacloud.com/help/en/model-studio/qwen-vl-ocr)

后端以 OpenAI 兼容格式发送扫描框裁切图，并从 `choices[0].message.content` 读取文字。仅当识别文本中包含「福」时返回 `isFu: true`。

### 环境变量

复制 `.env.example` 为 `.env`，填写：

```env
QWEN_API_KEY=你的千问API_KEY
QWEN_BASE_URL=https://maas.qianwenapi.com/compatible-mode/v1
QWEN_OCR_MODEL=qwen-vl-ocr-2025-11-20
PORT=8787
VITE_API_BASE_URL=
```

不要把 API Key 写入 `VITE_` 前缀变量，也不要提交 `.env`。API Key 必须只存在于服务端。API 调用可能产生费用，按千问控制台实际模型计费为准。

## 本地运行

需要 Node.js 20 或更新版本。

```bash
npm install
cp .env.example .env
npm run dev
```

Windows PowerShell：

```powershell
Copy-Item .env.example .env
```

打开 `http://localhost:5173`。Vite 将 `/api` 请求代理到本地 Express 服务 `http://localhost:8787`。未配置 API Key 时，页面会显示「待配置」，真实识别请求会返回配置错误，不会假装识别成功。

## 正式部署：GitHub Pages 前端 + Vercel API

GitHub Pages 只托管静态前端，不能运行 OCR 后端。因此采用双端部署：前端发布到 GitHub Pages，`api/` 下的 OCR 接口部署到 Vercel。Vercel 同时会提供一个可访问的完整站点地址；大陆访问稳定性请见文末说明。

### A. 部署 OCR API 到 Vercel

1. 将本项目推送到 GitHub 仓库。
2. 在 Vercel 选择 `Add New → Project`，导入该仓库。
3. 在 Vercel 项目环境变量中添加：
   - `QWEN_API_KEY`：千问 API Key（请在 Vercel 页面直接添加，不要放入 GitHub）
   - `QWEN_BASE_URL`：`https://maas.qianwenapi.com/compatible-mode/v1`
   - `QWEN_OCR_MODEL`：`qwen-vl-ocr-2025-11-20`
   - `CORS_ORIGIN`：`https://tter1boom.github.io`（不带仓库路径）

4. 部署后记下 Vercel 域名，例如 `https://fujian-fu-demo.vercel.app`。

### B. 配置 GitHub Pages 前端

1. 在 GitHub 仓库进入 `Settings → Secrets and variables → Actions → New repository secret`。
2. 新建 Secret：
   - Name：`VITE_API_BASE_URL`
   - Value：上一步的 Vercel 域名，例如 `https://fujian-fu-api.vercel.app`
3. 进入 `Settings → Pages`，选择 `GitHub Actions` 作为发布来源。
4. 推送到 `main` 分支，等待 `Deploy mobile app to GitHub Pages` 工作流成功。
5. 复制 GitHub Pages 的 HTTPS 地址，生成二维码分享；也可分享 Vercel 地址。

注意：若只部署 GitHub Pages 而没有配置 Vercel API，网页界面仍能打开，但真实 OCR 不可用。正式二维码发布前，必须先测试 `/api/health` 显示 `configured: true`，并使用真实手写福字完成一次识别。

## 手机摄像头

摄像头需要 HTTPS 和用户授权。正式测试建议使用 iPhone Safari、Android Chrome 和微信内置浏览器分别验证。当前相机识别会只截取屏幕取景框内的画面；上传照片则裁切中央区域以尽量排除边缘印刷字。

识别图片会通过 HTTPS 发送到千问 Qwen-VL-OCR 接口处理；本项目后端不将图片写入本地磁盘或数据库。活动现场应在入口处告知参与者这一点，并避免把无关人脸或个人信息放入取景框。

## 收集逻辑

- OCR 识别文本包含「福」：从尚未收集的福印中随机抽取一枚并自动收集。
- OCR 未识别到「福」：不发放福印，提示重新拍摄。
- 五枚全部收集后：再次识别仍会随机展示一枚已收集福印，不增加总数。
- 收集记录保存在当前浏览器 LocalStorage，不同设备之间不自动同步。

## 项目结构

```text
fujian-fu-demo/
├─ api/
│  ├─ health.js              # Qwen OCR 服务状态
│  └─ recognize.js           # Vercel Qwen-VL-OCR 代理
├─ server/index.js           # 本地 Express OCR API
├─ src/App.tsx               # 手机端页面与相机识别流程
├─ src/styles.css            # 暖冬 UI、取景框与动效
├─ src/data/themes.ts        # 五福文化内容
├─ src/lib/api.ts            # 前端 API 客户端（无模拟回退）
├─ .github/workflows/        # GitHub Pages 部署工作流
├─ .env.example              # 服务端环境变量模板
└─ vercel.json               # Vercel 部署配置
```
