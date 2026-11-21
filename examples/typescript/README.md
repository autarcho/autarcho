# TypeScript

No runtime dependencies. `fetch` plus a small server-sent-events reader, which is the part every SDK
hides and every hand-rolled client gets wrong.

```sh
export AUTARCHO_API_KEY=ak_...
export AUTARCHO_MODEL=<model id from GET /v1/models>
npx tsx chat.ts "Name three uses for a shed."
```

Requires Node 18 or later for `fetch`. To typecheck it:

```sh
npm install
npm run check
```

What it demonstrates:

- `stream: true` returns `text/event-stream`, one `data:` line per event, terminated by
  `data: [DONE]`.
- A read can split an event, so the parser buffers and splits on the blank line that ends an event
  rather than assuming one read is one event.
- Lines that are not `data:` are keepalives or comments and are ignored.
- A non-200 is read as JSON, because the API answers errors as an OpenAI-shaped body carrying a
  `code` and a `retryable` flag rather than as plain text.

The `max_price_per_token_micro_usdc` field is an Autarcho extension. It is sent in the ordinary
request body because this example talks to the HTTP surface directly; a client using the OpenAI SDK
has to put it in `extra_body`, which the python example shows.
