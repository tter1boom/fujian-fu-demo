export const DEFAULT_QWEN_BASE_URL = 'https://maas.qianwenapi.com/compatible-mode/v1';
export const DEFAULT_QWEN_MODEL = 'qwen-vl-ocr-2025-11-20';

export function getQwenSettings() {
  const apiKey = process.env.QWEN_API_KEY || '';
  const baseUrl = (process.env.QWEN_BASE_URL || DEFAULT_QWEN_BASE_URL).replace(/\/+$/, '');
  const model = process.env.QWEN_OCR_MODEL || DEFAULT_QWEN_MODEL;
  const configured = Boolean(apiKey && !apiKey.includes('your-qwen') && baseUrl.startsWith('https://'));
  return { apiKey, baseUrl, model, configured };
}

function getRecognizedText(payload) {
  const content = payload?.choices?.[0]?.message?.content
    ?? payload?.output?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return String(payload?.output?.text || '');
  return content.map((item) => {
    if (typeof item?.text === 'string') return item.text;
    const words = item?.ocr_result?.words_info;
    if (Array.isArray(words)) return words.map((word) => word?.text || '').join('');
    return '';
  }).filter(Boolean).join('\n');
}

export async function recognize(imageDataUrl) {
  const { apiKey, baseUrl, model } = getQwenSettings();
  const endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
  const upstream = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: imageDataUrl },
            min_pixels: 3072,
            max_pixels: 8388608
          },
          {
            type: 'text',
            text: '请识别图片中出现的所有文字，保持原顺序，只输出识别结果，不要解释或翻译。'
          }
        ]
      }]
    }),
    signal: AbortSignal.timeout(45000)
  });

  const raw = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const message = raw?.error?.message || raw?.message || raw?.code || `千问 OCR 请求失败（${upstream.status}）`;
    const error = new Error(String(message));
    error.statusCode = upstream.status >= 500 ? 502 : upstream.status;
    error.requestId = raw?.request_id || raw?.id;
    throw error;
  }

  const recognizedText = getRecognizedText(raw).trim();
  return {
    isFu: recognizedText.replace(/\s/g, '').includes('福'),
    recognizedText,
    provider: 'qwen-vl-ocr',
    requestId: raw?.request_id || raw?.id || undefined
  };
}
