export const config = { api: { bodyParser: { sizeLimit: '12mb' } } };

function extractJson(text) {
  const cleaned = String(text || '').replace(/```json/gi, '').replace(/```/g, '').trim();
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  if (first < 0 || last <= first) throw new Error('模型没有返回可解析的 JSON');
  return JSON.parse(cleaned.slice(first, last + 1));
}

function setCors(req, res) {
  const allowed = process.env.CORS_ORIGIN || '';
  const origin = req.headers.origin || '';
  const host = req.headers.host || '';
  if (allowed === '*') res.setHeader('Access-Control-Allow-Origin', '*');
  else if ((allowed && origin === allowed) || (!allowed && origin && (origin === `https://${host}` || origin === `http://${host}`))) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = req.body || {};
    const { imageDataUrl, themeId } = body;
    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: '请上传有效的图片文件或拍摄福字' });
    }
    if (imageDataUrl.length > 10 * 1024 * 1024) return res.status(413).json({ error: '图片过大，请压缩后重试' });

    const apiKey = process.env.ARK_API_KEY || '';
    const model = process.env.ARK_MODEL || '';
    const baseUrl = (process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3').replace(/\/$/, '');
    const mockMode = String(process.env.MOCK_AI ?? (!apiKey || !model)).toLowerCase() === 'true' || !apiKey || !model;

    if (mockMode) {
      await new Promise((resolve) => setTimeout(resolve, 850));
      return res.status(200).json({ isFu: true, recognizedText: '福', confidence: 0.97, reason: '演示模式：模拟识别到手写“福”字。', provider: 'mock', themeId });
    }

    const prompt = `你是“福见榕城”冬至活动的手写福字识别器。请仔细检查图片中央的手写区域，不要把印刷标题、二维码、装饰图案当作手写内容。判断中央手写内容是否为汉字“福”。如果是“福”，isFu=true；如果是其他字、空白或无法判断，isFu=false。只输出严格 JSON，不要 Markdown，不要解释。JSON 格式：{"isFu":true,"recognizedText":"福","confidence":0.0,"reason":"简短原因"}。confidence 为 0 到 1 的数值。主题卡编号为 ${themeId || 'unknown'}，主题编号不影响是否为“福”的判断。`;

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 180,
        messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: imageDataUrl, detail: 'high' } }] }]
      })
    });
    const raw = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(upstream.status).json({ error: raw?.error?.message || raw?.message || `视觉模型请求失败（${upstream.status}）` });
    const content = raw?.choices?.[0]?.message?.content;
    const text = Array.isArray(content) ? content.map((part) => part.text || '').join('\n') : content;
    const parsed = extractJson(text);
    return res.status(200).json({
      isFu: Boolean(parsed.isFu),
      recognizedText: String(parsed.recognizedText || ''),
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0)),
      reason: String(parsed.reason || ''),
      provider: 'doubao',
      themeId
    });
  } catch (error) {
    console.error('[api/recognize]', error);
    return res.status(500).json({ error: error instanceof Error ? error.message : '识别服务发生错误' });
  }
}
