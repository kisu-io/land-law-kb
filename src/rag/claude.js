import { postJson } from '../utils/http.js';

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-6';

export async function askClaude(systemPrompt, userMessage) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not set');

  const response = await postJson(API_URL, {
    model: MODEL,
    max_tokens: 2048,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  }, {
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
  });

  if (response.error) throw new Error(response.error.message);
  return response.content[0].text;
}
