import { getQwenSettings } from '../lib/qwen.js';

function setCors(req, res) {
  const allowed = process.env.CORS_ORIGIN || '';
  const origin = req.headers.origin || '';
  const host = req.headers.host || '';
  if (allowed === '*') res.setHeader('Access-Control-Allow-Origin', '*');
  else if ((allowed && origin === allowed) || (!allowed && origin && (origin === `https://${host}` || origin === `http://${host}`))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const { configured, model } = getQwenSettings();
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ configured, model, provider: 'Qwen-VL-OCR' });
}
