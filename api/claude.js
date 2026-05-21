export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
  }

  const prompt = (body?.prompt || '').toString().trim();
  if (!prompt) return res.status(400).json({ error: 'Missing prompt' });

  const model = (body?.model || 'claude-sonnet-4-6').toString();
  const maxTokens = Math.min(parseInt(body?.max_tokens) || 3000, 8192);

  try {
    if (model.startsWith('gemini')) {
      return await callGemini(prompt, model, maxTokens, res);
    } else {
      return await callAnthropic(prompt, model, maxTokens, res);
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Upstream request failed' });
  }
}

async function callAnthropic(prompt, model, maxTokens, res) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'Missing ANTHROPIC_API_KEY' });

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }]
    })
  });

  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || 'Anthropic API error';
    return res.status(response.status).json({ error: message });
  }
  return res.status(200).json({ text: data?.content?.[0]?.text || '' });
}

async function callGemini(prompt, model, maxTokens, res) {
  const apiKey = process.env.Google_Vertex_AI_Key;
  if (!apiKey) return res.status(500).json({ error: 'Missing Google_Vertex_AI_Key' });

  // thinking 模型消耗额外 token，给足空间
  const outputTokens = Math.max(maxTokens, 8192);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: outputTokens }
    })
  });

  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || 'Gemini API error';
    return res.status(response.status).json({ error: message });
  }
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return res.status(200).json({ text });
}
