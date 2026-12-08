import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 8787);
const apiKey = process.env.ARK_API_KEY || '';
const model = process.env.ARK_MODEL || '';
const baseUrl = (process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3').replace(/\/$/, '');
const mockMode = String(process.env.MOCK_AI ?? (!apiKey || !model)).toLowerCase() === 'true' || !apiKey || !model;

app.use(cors());
app.use(express.json({ limit: '12mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ configured: Boolean(apiKey && model && !mockMode), mock: mockMode, model: model ? `${model.slice(0, 8)}…` : '未配置' });
});

function extractJson(text) {
  const cleaned = String(text || '').replace(/```json/gi, '').replace(/```/g, '').trim();
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  if (first < 0 || last <= first) throw new Error('模型没有返回可解析的 JSON');
  return JSON.parse(cleaned.slice(first, last + 1));
}

app.post('/api/recognize', async (req, res) => {
  try {
    const { imageDataUrl, themeId } = req.body || {};
    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: '请上传有效的图片文件或拍摄福字' });
    }
    if (imageDataUrl.length > 10 * 1024 * 1024) {
      return res.status(413).json({ error: '图片过大，请压缩后重试' });
    }

    if (mockMode) {
      await new Promise((resolve) => setTimeout(resolve, 1050));
      return res.json({
        isFu: true,
        recognizedText: '福',
        confidence: 0.97,
        reason: '演示模式：模拟识别到手写“福”字。配置豆包 API 后将调用真实视觉模型。',
        provider: 'mock',
        themeId
      });
    }

    const prompt = `你是“福见榕城”冬至活动的手写福字识别器。请仔细检查图片中央的手写区域（不要把印刷标题、二维码、装饰图案当作手写内容）。判断中央手写内容是否为汉字“福”。如果是“福”，isFu=true；如果是其他字、空白或无法判断，isFu=false。只输出严格 JSON，不要 Markdown，不要解释。JSON 格式：{"isFu":true,"recognizedText":"福","confidence":0.0,"reason":"简短原因"}。confidence 为 0 到 1 的数值。主题卡编号为 ${themeId || 'unknown'}，主题编号不影响是否为“福”的判断。`;

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 180,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageDataUrl, detail: 'high' } }
          ]
        }]
      })
    });

    const raw = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message = raw?.error?.message || raw?.message || `豆包 API 请求失败（${upstream.status}）`;
      return res.status(upstream.status).json({ error: message });
    }
    const content = raw?.choices?.[0]?.message?.content;
    const text = Array.isArray(content) ? content.map((part) => part.text || '').join('\n') : content;
    const parsed = extractJson(text);
    return res.json({
      isFu: Boolean(parsed.isFu),
      recognizedText: String(parsed.recognizedText || ''),
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0)),
      reason: String(parsed.reason || ''),
      provider: 'doubao',
      themeId
    });
  } catch (error) {
    console.error('[recognize]', error);
    return res.status(500).json({ error: error.message || '识别服务发生错误' });
  }
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, '../dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distPath));
  app.get(/.*/, (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

app.listen(port, '0.0.0.0', () => {
  console.log(`福见榕城 API server running at http://localhost:${port}`);
  console.log(mockMode ? 'AI mode: MOCK (set ARK_API_KEY + ARK_MODEL to enable Doubao)' : `AI mode: Doubao (${model})`);
});
