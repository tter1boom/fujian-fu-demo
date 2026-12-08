import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getQwenSettings, recognizeImage } from '../lib/qwen.js';

const app = express();
const port = Number(process.env.PORT || 8787);
const { model: defaultModel } = getQwenSettings();

app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { configured, model } = getQwenSettings();
  res.json({ configured, model, provider: 'Qwen-VL-OCR' });
});

app.post('/api/recognize', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!getQwenSettings().configured) {
    return res.status(503).json({ error: '识别服务尚未配置，请在服务端环境变量中填写千问 API Key。' });
  }

  const { imageDataUrl } = req.body || {};
  if (typeof imageDataUrl !== 'string' || !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(imageDataUrl)) {
    return res.status(400).json({ error: '请上传有效的福字照片。' });
  }
  if (imageDataUrl.length > 4.5 * 1024 * 1024) {
    return res.status(413).json({ error: '图片过大，请重新拍摄或压缩后上传。' });
  }

  try {
    const { recognizedText, requestId } = await recognizeImage(imageDataUrl);
    const isFu = recognizedText.replace(/\s/g, '').includes('福');
    return res.json({ isFu, recognizedText, provider: 'qwen-vl-ocr', requestId });
  } catch (error) {
    console.error('[qwen-vl-ocr]', error);
    const status = error?.status >= 400 && error?.status < 500 ? error.status : 502;
    const message = error instanceof Error && error.name === 'TimeoutError'
      ? '识别超时，请检查网络后重试。'
      : error instanceof Error ? error.message : '识别服务发生错误';
    return res.status(status).json({ error: message, requestId: error?.requestId });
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
  console.log(configured ? `AI mode: Qwen-VL-OCR (${model})` : 'AI mode: NOT CONFIGURED (set QWEN_API_KEY)');
});
