export type RecognitionResult = {
  isFu: boolean;
  recognizedText: string;
  confidence: number;
  reason: string;
  provider: 'mock' | 'doubao';
};

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const LOCAL_MOCK_ALLOWED = import.meta.env.VITE_ALLOW_MOCK !== 'false';

function mockResult(): RecognitionResult {
  return {
    isFu: true,
    recognizedText: '福',
    confidence: 0.97,
    reason: '静态站点演示模式：模拟识别到手写“福”字。接入后端视觉 API 后将执行真实识别。',
    provider: 'mock'
  };
}

export async function getApiStatus() {
  const response = await fetch(`${API_BASE}/api/health`);
  if (!response.ok) throw new Error('无法连接识别服务');
  return response.json() as Promise<{ configured: boolean; mock: boolean; model: string }>;
}

export async function recognizeFu(imageDataUrl: string, themeId: string): Promise<RecognitionResult> {
  try {
    const response = await fetch(`${API_BASE}/api/recognize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageDataUrl, themeId })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 404 && LOCAL_MOCK_ALLOWED) {
        await new Promise((resolve) => window.setTimeout(resolve, 650));
        return mockResult();
      }
      throw new Error(payload.error || '识别请求失败，请稍后重试');
    }
    return payload as RecognitionResult;
  } catch (error) {
    if (LOCAL_MOCK_ALLOWED && error instanceof TypeError) {
      await new Promise((resolve) => window.setTimeout(resolve, 650));
      return mockResult();
    }
    throw error;
  }
}
