export type RecognitionResult = {
  isFu: boolean;
  recognizedText: string;
  provider: 'qwen-vl-ocr';
  requestId?: string;
};

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export async function getApiStatus() {
  const response = await fetch(`${API_BASE}/api/health`, { cache: 'no-store' });
  if (!response.ok) throw new Error('无法连接识别服务');
  return response.json() as Promise<{ configured: boolean; model: string }>;
}

export async function recognizeFu(imageDataUrl: string): Promise<RecognitionResult> {
  const response = await fetch(`${API_BASE}/api/recognize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageDataUrl })
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || '识别请求失败，请稍后重试');
  return payload as RecognitionResult;
}
