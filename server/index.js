import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getQwenSettings, recognize } from '../cloudbase-function/qwen.js';

const app = express();
const port = Number(process.env.PORT || 8787);
const { model: defaultModel } = getQwenSettings();

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || !allowedOrigins.length || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  }
}));
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { configured, model } = getQwenSettings();
  return res.json({ configured, model, provider: 'Qwen-VL-OCR' });
});

app.post('/api/recognize', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!getQwenSettings().configured) {
    return res.status(503).json({ error: '识别服务尚未配置，请在服务端环境变量中填写 QWEN_API_KEY。' });
  }

  const { imageDataUrl } = req.body || {};
  if (typeof imageDataUrl !== 'string' || !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(imageDataUrl)) {
    return res.status(400).json({ error: '请上传有效的福字照片。' });
  }
  if (imageDataUrl.length > 4.5 * 1024 * 1024) {
    return res.status(413).json({ error: '图片过大，请重新拍摄或压缩后上传。' });
  }

  try {
    return res.json(await recognize(imageDataUrl));
  } catch (error) {
    console.error('[qwen-vl-ocr]', error);
    const statusCode = Number(error?.statusCode) || 502;
    const message = error?.name === 'TimeoutError' || error?.name === 'AbortError'
      ? '识别超时，请检查网络后重试。'
      : error?.message || '识别服务发生错误';
    return res.status(statusCode).json({ error: message, requestId: error?.requestId });
  }
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, '../dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distPath));
  app.get(/.*/, (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

app.listen(port, '0.0.0.0', () => {
  const { configured, model } = getQwenSettings();
  console.log(`福见榕城 API server running at http://localhost:${port}`);
  console.log(configured ? `AI mode: Qwen-VL-OCR (${model})` : `AI mode: NOT CONFIGURED (set QWEN_API_KEY; default model ${defaultModel})`);
});
