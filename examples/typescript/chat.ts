/**
 * Chat against the Autarcho API with nothing but `fetch`.
 *
 *   export AUTARCHO_API_KEY=ak_...
 *   export AUTARCHO_MODEL=<model id from GET /v1/models>
 *   npx tsx chat.ts "Name three uses for a shed."
 *
 * Node 18 or later. The interesting part is the SSE reader: an event can arrive
 * split across reads, so the buffer is split on the blank line that terminates
 * an event rather than on every chunk.
 */

const BASE_URL = process.env.AUTARCHO_BASE_URL ?? 'https://api.autarcho.com/v1';
const API_KEY = process.env.AUTARCHO_API_KEY;
const MODEL = process.env.AUTARCHO_MODEL;

async function main(): Promise<number> {
  if (!API_KEY || !MODEL) {
    console.error('set AUTARCHO_API_KEY and AUTARCHO_MODEL');
    return 2;
  }

  const prompt = process.argv[2] ?? 'Reply with the single word: ready';

  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${API_KEY}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 256,
      stream: true,
      // Per-request ceiling. The API refuses with 402 before reserving
      // credit if the model costs more than this.
      max_price_per_token_micro_usdc: 5
    })
  });

  if (!response.ok || !response.body) {
    // Errors are an OpenAI-shaped body, not plain text: code and retryable are
    // the parts a client should switch on rather than the prose.
    const body = await response.text();
    console.error(`${response.status} ${body}`);
    return 1;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const event = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf('\n\n');

      for (const line of event.split('\n')) {
        if (!line.startsWith('data:')) continue; // keepalive or comment
        const data = line.slice(5).trim();
        if (data === '[DONE]') {
          process.stdout.write('\n');
          return 0;
        }
        try {
          const chunk = JSON.parse(data);
          const text = chunk.choices?.[0]?.delta?.content;
          if (text) process.stdout.write(text);
        } catch {
          // A partial JSON line is not worth crashing over; the next event
          // re-synchronises because events are delimited by blank lines.
        }
      }
    }
  }

  process.stdout.write('\n');
  return 0;
}

main().then((code) => process.exit(code));
