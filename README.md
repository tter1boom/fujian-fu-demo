# 福见榕城 · 手机端 AI 识福 H5 V1.3

智能工程学院冬至主题数字文化互动项目。前端使用 GitHub Pages 发布，OCR 后端改为腾讯云 CloudBase HTTP 云函数，识别服务调用阿里云百炼 Qwen-VL-OCR。只有真实 OCR 结果包含汉字「福」时，系统才会随机发放一枚尚未收集的福印。

## V1.3 部署调整

- 移除 Vercel Functions 和 `vercel.json`，后端统一改为腾讯云 CloudBase HTTP 云函数。
- 新增 `cloudbase-function/`，提供无第三方运行依赖的 Node.js HTTP API。
- 云函数监听 CloudBase HTTP 云函数要求的 9000 端口。
- 支持 CloudBase HTTP 网关 `/api` 路由前缀被剥离或透传两种模式。
- 前端仍通过 `VITE_API_BASE_URL` 指向后端域名，GitHub Pages 部署流程不变。
- API Key 仅保存在 CloudBase 云函数环境变量中，不进入前端构建产物。

## 技术架构

- 前端：GitHub Pages + React + Vite + TypeScript。
- 后端：腾讯云 CloudBase HTTP 云函数（Node.js 20.19）。
- AI：阿里云百炼 Qwen-VL-OCR。
- 动画：GSAP、tsParticles、Lottie Web。
- 图像处理：Canvas。
- 本地状态：LocalStorage。

## Qwen-VL-OCR 接口

- 模型：`qwen-vl-ocr-2025-11-20`
- Base URL：`https://maas.qianwenapi.com/compatible-mode/v1`
- 请求：OpenAI 兼容的 `POST /chat/completions`
- 官方文档：[Qwen-VL-OCR API Reference](https://www.alibabacloud.com/help/en/model-studio/qwen-vl-ocr-api-reference.md)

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

打开 `http://localhost:5173`。Vite 会将 `/api` 请求代理到本地 Express 服务 `http://localhost:8787`。本地 `.env` 中填入 `QWEN_API_KEY`；`VITE_API_BASE_URL` 保持空白即可。兼容接口 Base URL 和 OCR 模型已有默认值。

## 正式部署架构

```text
手机浏览器
   │
   ▼
GitHub Pages（React H5）
   │  HTTPS /api/recognize
   ▼
腾讯云 CloudBase HTTP 网关
   │
   ▼
CloudBase HTTP 云函数（Node.js）
   │  服务端持有 API Key
   ▼
阿里云百炼 Qwen-VL-OCR
```

### A. 部署后端到腾讯云 CloudBase

1. 登录 [腾讯云 CloudBase 控制台](https://tcb.cloud.tencent.com/)，创建一个云开发环境。建议选择离百炼业务空间较近的地域；如果百炼 Workspace 在北京，优先考虑北京地域（以控制台实际可选地域为准）。
2. 进入「云函数」，新建 **HTTP 云函数**，名称填写 `fujian-fu-api`。
3. 运行时选择 **Node.js 20.19**。启动脚本使用腾讯云 Node.js 20 运行时路径。
4. 上传项目包中的 `cloudbase-function-deploy.zip`。ZIP 内层必须直接是 `index.js`、`package.json`、`scf_bootstrap`，不能多套一层文件夹。
5. 在函数环境变量中添加：

   | 变量 | 值 |
   |---|---|
   | `QWEN_API_KEY` | 千问 API Key；你之后在控制台补上即可 |
   | `QWEN_BASE_URL` | `https://maas.qianwenapi.com/compatible-mode/v1` |
   | `QWEN_OCR_MODEL` | `qwen-vl-ocr-2025-11-20` |
   | `CORS_ORIGIN` | `https://tter1boom.github.io,http://localhost:5173` |

6. 函数配置建议：内存 512 MB，超时时间 60 秒。代码中的 Qwen 请求超时为 45 秒，因此云函数超时时间必须更长。函数需要访问千问公网 API，确认出站公网访问可用。
7. 部署完成后，在「HTTP 网关 → 路由管理」创建路由：
   - 域名：选择环境默认域名。
   - 路径：`/api`。
   - 关联资源：云函数 `fujian-fu-api`。
   - 版本：`$LATEST` 或 `$DEFAULT`。
   - 路径透传：建议关闭；当前后端同时兼容关闭和开启两种模式。
8. 在「HTTP 网关 → 跨域设置」中，将 `https://你的用户名.github.io` 加入安全域名白名单，并为 `/api` 路由开启跨域校验。若要本地调试，再加入 `http://localhost:5173`。函数自身也会检查 `CORS_ORIGIN` 环境变量。
9. 测试健康接口：

   ```text
   https://legal-salamander-d5eswqocad25242-1554933085.ap-shanghai.app.tcloudbase.com/api/health
   ```

   正常应返回 JSON，且 `configured` 为 `true`。然后用真实手写福字执行一次识别。

**注意：** CloudBase 默认域名官方定位为测试用途，不承诺 SLA；正式公开活动建议绑定已完成 ICP 备案的自定义域名。若只是先做校内试用，可先用默认域名验证链路，正式发给老师前再确认访问限制和稳定性。

### B. 部署前端到 GitHub Pages

1. 将本项目根目录完整推送到 GitHub 仓库的 `main` 分支。
2. 确认仓库 `Settings → Pages` 的发布来源为 `GitHub Actions`。
3. 工作流已配置 CloudBase 环境默认域名，无需将 API Key 放进 GitHub。推送代码或手动运行 `Deploy mobile app to GitHub Pages`。
4. GitHub Actions 会把 `VITE_API_BASE_URL` 写入前端，页面随后请求 `${VITE_API_BASE_URL}/api/health` 和 `/api/recognize`。
5. 复制 GitHub Pages 的 HTTPS 地址，生成二维码给老师使用。

### C. CloudBase 后端单独部署包

项目根目录中的 `cloudbase-function-deploy.zip` 是单独上传给 CloudBase 的后端包。若只更新后端，不必重新部署 GitHub Pages；若修改了前端，再推送 GitHub 即可。

## 安全与费用

- 千问 API Key 只能放在 CloudBase 云函数环境变量 `QWEN_API_KEY` 中，不能写入 `VITE_` 变量、前端源码或 GitHub。
- 识别图片会经 HTTPS 发送给千问进行 OCR；后端不把图片写入磁盘或数据库。活动现场建议告知参与者，并避免拍入无关人脸或个人信息。
- CloudBase HTTP 云函数和百炼模型均可能产生费用，按各自控制台实际计费为准。建议在 CloudBase 网关设置合理的限频，并在百炼控制台关注调用量。
- CloudBase 默认域名仅用于测试，不承诺 SLA；正式对外公开活动建议绑定已备案的自定义域名。

## 手机端要求

- 摄像头需要 HTTPS 和用户授权。
- 建议使用 iOS Safari、Android Chrome 和微信内置浏览器分别测试。
- 若微信内置浏览器不授予相机权限，可使用图片上传入口。
- 识别记录保存在当前设备 LocalStorage，不会跨设备同步；清理浏览器数据会清除本机记录。

## 项目结构

```text
fujian-fu/
├─ .github/workflows/deploy-pages.yml
├─ cloudbase-function/
│  ├─ index.js
│  ├─ package.json
│  ├─ scf_bootstrap
│  └─ README.md
├─ server/index.js             # 本地开发 API
├─ src/                        # React 手机端 H5
├─ .env.example
├─ package.json
└─ vite.config.ts
```
