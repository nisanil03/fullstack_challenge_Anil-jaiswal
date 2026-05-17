/**
 * AI summaries via Google Gemini. Falls back to local summary if API fails.
 */
export async function generateNoteInsights(content) {
  const text = (content || '').trim();

  if (!text) {
    return {
      summary: 'No content to summarize.',
      action_items: [],
      suggested_title: 'Untitled Note',
      aiFallback: false,
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';

  if (!apiKey) {
    return { ...mockInsights(text), aiFallback: true, fallbackReason: 'no_api_key' };
  }

  const prompt = `Analyze this note and return ONLY valid JSON (no markdown) with keys:
summary (2-3 sentences string),
action_items (array of short strings),
suggested_title (string).

Note:
${text}`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3 },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      const isQuota =
        response.status === 429 ||
        errText.includes('RESOURCE_EXHAUSTED') ||
        errText.includes('quota');
      if (isQuota) {
        return { ...mockInsights(text), aiFallback: true, fallbackReason: 'quota' };
      }
      return { ...mockInsights(text), aiFallback: true, fallbackReason: 'api_error' };
    }

    const data = await response.json();
    const raw =
      data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '{}';
    const cleaned = raw.replace(/```json|```/g, '').trim();

    const parsed = JSON.parse(cleaned);
    return {
      summary: parsed.summary || '',
      action_items: parsed.action_items || parsed.actionItems || [],
      suggested_title: parsed.suggested_title || parsed.suggestedTitle || 'Untitled',
      aiFallback: false,
    };
  } catch {
    return { ...mockInsights(text), aiFallback: true, fallbackReason: 'api_error' };
  }
}

function mockInsights(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const firstLine = lines[0] || 'My Note';
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text.slice(0, 160)];
  const summary =
    sentences.slice(0, 2).join(' ').trim() ||
    `Brief note (${text.split(/\s+/).length} words).`;

  const bulletItems = lines
    .filter((l) => /^[-*•]\s/.test(l) || /^\d+\.\s/.test(l))
    .map((l) => l.replace(/^[-*•\d.]+\s*/, '').trim())
    .filter(Boolean);

  const action_items =
    bulletItems.length > 0
      ? bulletItems.slice(0, 5)
      : ['Review and refine this note', 'Add key details or next steps'];

  const suggested_title =
    firstLine.length > 60 ? `${firstLine.slice(0, 57)}...` : firstLine;

  return {
    summary,
    action_items,
    suggested_title,
  };
}
