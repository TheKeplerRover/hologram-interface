import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

function readLocalEnvValue(name) {
  try {
    const envPath = join(process.cwd(), '.env.local');
    if (!existsSync(envPath)) return '';
    const raw = readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      if (key !== name) continue;
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      return value;
    }
  } catch (err) {
    console.warn('[transcribe] Failed to read .env.local:', err?.message || err);
  }
  return '';
}

function getApiKey() {
  return process.env.GROQ_API_KEY || readLocalEnvValue('GROQ_API_KEY');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return res.status(500).json({ error: 'Server misconfigured: missing GROQ_API_KEY' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }

  const { audio, mimeType = 'audio/webm' } = body || {};
  if (!audio) return res.status(400).json({ error: 'Missing audio' });

  try {
    const buffer = Buffer.from(audio, 'base64');
    const blob = new Blob([buffer], { type: mimeType });
    const ext = mimeType.includes('ogg') ? 'ogg'
              : mimeType.includes('mp4') ? 'mp4'
              : 'webm';

    const form = new FormData();
    form.append('file', new File([blob], `audio.${ext}`, { type: mimeType }));
    form.append('model', 'whisper-large-v3-turbo');
    // No language hint — Whisper auto-detects zh/en/etc.

    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: form
    });

    const data = await response.json();
    if (!response.ok) {
      const msg = data?.error?.message || 'Whisper API error';
      return res.status(response.status).json({ error: msg });
    }

    return res.status(200).json({ text: data.text || '' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Transcription failed' });
  }
}
