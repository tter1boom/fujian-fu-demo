import { createServer } from 'node:http';
import { getQwenSettings, recognize } from './qwen.js';

const PORT = Number(process.env.PORT || 9000);
const MAX_BODY_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_LENGTH = 4.5 * 1024 * 1024;

function allowedOrigins() {
  return (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

function applyCors(req, res) {
  const origin = req.headers.origin || '';
  const allowed = allowedOrigins();
  const originAllowed = !origin || allowed.includes('*') || allowed.includes(origin);

  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');

  if (origin && originAllowed) {
    res.setHeader('Access-Control-Allow-Origin', allowed.includes('*') ? '*' : origin);
  }
  return originAllowed;
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function getPath(req) {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  // Support either HTTP Gateway path-prefix behavior.
  return pathname.startsWith('/api/') ? pathname.slice(4) : pathname;
}

async function readJson(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      const error = new Error('请求体过大，请压缩图片后重试。');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    const error = new Error('请求数据格式不正确。');
    error.statusCode = 400;
    throw error;
  }
}

const server = createServer(async (req, res) => {
  const originAllowed = applyCors(req, res);
  const pathname = getPath(req);

  if (req.method === 'OPTIONS') {
    res.writeHead(originAllowed ? 204 : 403);
    return res.end();
  }
  if (!originAllowed) return sendJson(res, 403, { error: '当前网页来源未加入 API 白名单。' });

  if (req.method === 'GET' && pathname === '/health') {
    const { configured, model } = getQwenSettings();
    return sendJson(res, 200, {
      configured,
      model,
      provider: 'Qwen-VL-OCR',
      backend: 'Tencent CloudBase HTTP Function'
    });
  }

  if (req.method === 'GET' && pathname === '/') {
    return sendJson(res, 200, { service: '福见榕城 Qwen OCR API', status: 'ok' });
  }

  if (req.method === 'POST' && pathname === '/recognize') {
    if (!getQwenSettings().configured) {
      return sendJson(res, 503, { error: '识别服务尚未配置，请在 CloudBase 云函数环境变量中填写 QWEN_API_KEY。' });
    }

    try {
      const body = await readJson(req);
      const imageDataUrl = body?.imageDataUrl;
      if (typeof imageDataUrl !== 'string' || !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(imageDataUrl)) {
        return sendJson(res, 400, { error: '请上传有效的福字照片。' });
      }
      if (imageDataUrl.length > MAX_IMAGE_LENGTH) {
        return sendJson(res, 413, { error: '图片过大，请重新拍摄或压缩后上传。' });
      }
      return sendJson(res, 200, await recognize(imageDataUrl));
    } catch (error) {
      console.error('[qwen-vl-ocr]', error);
      const statusCode = Number(error?.statusCode) || 502;
      const message = error?.name === 'TimeoutError' || error?.name === 'AbortError'
        ? '识别超时，请稍后重试。'
        : error?.message || '识别服务发生错误';
      return sendJson(res, statusCode, { error: message, requestId: error?.requestId });
    }
  }

  if (pathname === '/health' || pathname === '/recognize') {
    return sendJson(res, 405, { error: '请求方法不正确。' });
  }
  return sendJson(res, 404, { error: '接口不存在。' });
});

server.listen(PORT, '0.0.0.0', () => {
  const { configured, model } = getQwenSettings();
  console.log(`[fujian-fu] CloudBase HTTP API listening on 0.0.0.0:${PORT}`);
  console.log(`[fujian-fu] Qwen OCR configured: ${configured}; model: ${model}`);
});
