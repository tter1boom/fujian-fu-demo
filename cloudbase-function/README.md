# 福见榕城 CloudBase OCR API

此目录是单独部署到腾讯云 CloudBase 的 HTTP 云函数。前端仍部署在 GitHub Pages，浏览器通过 CloudBase HTTP 网关访问 `/api/health` 和 `/api/recognize`。

## 部署包

使用项目根目录旁边生成的 `cloudbase-function-deploy.zip`。ZIP 根目录必须直接包含 `index.js`、`package.json`、`scf_bootstrap`，不要再套一层目录。

## 控制台配置

- 函数类型：HTTP 云函数
- 函数名称：`fujian-fu-api`
- 运行时：Node.js 20.19
- 内存：建议 512 MB
- 超时时间：建议 60 秒（OCR 请求自身超时为 45 秒）
- 网络：保持公网访问开启，以便调用阿里云百炼

环境变量：

- `QWEN_API_KEY`：千问 API Key（由项目使用者自行填写）
- `QWEN_BASE_URL`：`https://maas.qianwenapi.com/compatible-mode/v1`
- `QWEN_OCR_MODEL`：`qwen-vl-ocr-2025-11-20`
- `CORS_ORIGIN`：允许的前端 Origin，多个值用英文逗号分隔，例如 `https://tter1boom.github.io,http://localhost:5173`

HTTP 网关创建路由：路径 `/api`，目标函数 `fujian-fu-api`。建议关闭路径透传（默认行为），本函数也兼容开启路径透传。开启跨域校验，并把 GitHub Pages 的 Origin 加入安全域名白名单。

测试：

- `GET https://<env-id>.<region>.app.tcloudbase.com/api/health`
- `POST https://<env-id>.<region>.app.tcloudbase.com/api/recognize`，JSON body 为 `{ "imageDataUrl": "data:image/jpeg;base64,..." }`

注意：CloudBase 默认域名仅用于测试，正式公开活动建议绑定已备案的自定义域名。
