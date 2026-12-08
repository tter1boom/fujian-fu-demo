import { getQwenSettings, recognizeImage } from '../lib/qwen.js';

export const config = { api: { bodyParser: { sizeLimit: '5mb' } } };

function setCors(req, res) {
  const allowed = process.env.CORS_ORIGIN || '';
  const origin = req.headers.origin || '';
  const host = req.headers.host || '';
  if (allowed === '*') res.setHeader('Access-Control-Allow-Origin', '*');
  else if ((allowed && origin === allowed) || (!allowed && origin && (origin === `https://${host}` || origin === `http://${host}`))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  setCors(req, res);
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (!getQwenSettings().configured) {
    return res.status(503).json({ error: '识别服务尚未配置，请在 Vercel 环境变量中填写千问 API Key。' });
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
    return res.status(200).json({
      isFu,
      recognizedText,
      provider: 'qwen-vl-ocr',
      requestId
    });
  } catch (error) {
    console.error('[qwen-vl-ocr]', error);
    const status = error?.status >= 400 && error?.status < 500 ? error.status : 502;
    const message = error instanceof Error && error.name === 'TimeoutError'
      ? '识别超时，请稍后重试。'
      : error instanceof Error ? error.message : '识别服务发生错误';
    return res.status(status).json({ error: message, requestId: error?.requestId });
  }
}
