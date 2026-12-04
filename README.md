# Autarcho API

OpenAI-compatible inference on a decentralised network of independent operators. You pay for the
tokens a request uses, in USDC on Solana. There is no subscription and no sign-up form.

- Base URL: `https://api.autarcho.com/v1`
- Live state: <https://api.autarcho.com/observe>
- Site: <https://autarcho.com>
- Support: <https://discord.gg/4qx4rsCSE>

This repository is documentation and integration examples. The software that runs the network is
proprietary: nothing here is a build of it, and there is no source code to clone. The code in
[`examples/`](examples/) is MIT-licensed; that licence covers the examples and nothing else.

## Quick start

### 1. Make a key

```sh
KEY="ak_$(openssl rand -hex 32)"
```

A key is `ak_` followed by 64 lowercase hex characters, and your client makes it up. There is no
registration step: only a hash of the key is stored, so it cannot be recovered if you lose it. A key nobody has funded is not an account yet; it becomes one when the first deposit
confirms.

### 2. Add credit

```sh
curl -s "https://api.autarcho.com/deposits/intent?amount=10" \
  -H "Authorization: Bearer $KEY"
```

The response carries the treasury address, the USDC mint, the amount and a `solana_pay_url`. Pay
that from any Solana wallet; the balance appears under the key once the transfer confirms. The
amount is in USDC and defaults to 10. Card payment is not supported.

**There is no free tier and no trial grant.** A key with no credit is refused with
`402 insufficient_quota` at the API boundary, before any model runs, and that refusal is
deliberately identical to the one a spent key receives.

### 3. Send a request

```sh
curl -s https://api.autarcho.com/v1/chat/completions \
  -H "Authorization: Bearer $KEY" \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "phi-4-mini-instruct",
    "messages": [{"role": "user", "content": "Reply with the single word: ready"}],
    "max_tokens": 16
  }'
```

Any OpenAI-compatible client works. Point it at the base URL above and pass the key as a bearer
token:

```sh
OPENAI_BASE_URL=https://api.autarcho.com/v1
OPENAI_API_KEY=ak_...
```

## Keys and refusals

| Response | Meaning |
| --- | --- |
| `402 insufficient_quota` | The key is in the correct format but has no credit, or its balance is spent. Nothing was charged. |
| `401 invalid_api_key` | The value is not a key in the minted format, or the key has been retired by a rotation. |
| `404 model_not_found` | The model was never listed, or it has left the catalogue. Retrying will not help. |
| `503` | Nobody is serving this model at the moment, though it exists. Retry later. |

A rotation (from the client, or by an operator with the admin token) moves the balance to a new key
and records the old one as retired, so a leaked key can be retired without losing the money on
it.

## Models

`GET /v1/models` lists what is registered and verified. Whether a request is served depends on an
operator being online for that model, so a listed model is not a promise of capacity.

A model is identified by its file and checked when it is downloaded, so the same file is the
same model everywhere and a file with different bytes is a different one. Use the hash rather than an alias when a call has to mean the
same model next month: an alias is a convenience and its owner can point it elsewhere.

## Pricing

The price is set per model by the operator who registered it, and it can change. It is shown
before you send:

```sh
curl "https://api.autarcho.com/model/<model-hash>/price?for_client=true"
```

Two rates are billed: generated tokens at the model's output rate, and decoded prompt tokens at
its input rate. When a model sets no input rate, the prompt is billed at a quarter of the output
rate. A resent conversation is cheaper, not free: the cached prefix is not decoded, so it is not
billed, and `usage.prompt_tokens` reports only the part that was.

`usage.cost_micro_usdc` is the amount actually charged for a request. The deployment has a
default price, but it is not a promise about a particular model: read the rate the model
publishes.

Operators keep 80% of each job; the remaining 20% is the protocol fee.

Every request may carry `max_price_per_token_micro_usdc`. A request whose price exceeds that
ceiling is refused with `402` before any credit is reserved.

## What this is not

- **Not confidential.** A prompt runs on an independent operator's machine, which can read it. Do
  not send secrets, credentials, or anything you would not hand to a stranger.
- **Not uniform.** Latency and context window depend on which operator is serving, and models differ
  in size and speed.
- **Not a guarantee of capacity.** Models go offline when operators do.
- **Not an open-source product.** The examples are MIT. The network software is not published.

## Limits

- A model reads what it declares. Text, images, audio and video are supported where the model
  says so, and `input_modalities` on the model is the list your client should read. A kind the
  model cannot read is refused by name, not ignored.
- `stop`, `seed`, `logprobs` and `n > 1` are refused with an error that names the parameter rather
  than being silently ignored.
- `usage.prompt_tokens` is the decoded prompt count. `usage.prompt_tokens_measured` says whether
  it was measured; a worker that predates input billing reports `false` and `0`.
- Streaming, tool calls, JSON mode and JSON Schema output all work. A streamed tool call arrives
  complete at the end of the stream, because a name and its arguments cannot be split before both
  exist.

## Deposits

`POST /deposits/intent?amount=<usdc>` returns a reference, an address and a `solana_pay_url`. The
balance appears once the transfer confirms. Transfers are irreversible: an amount sent
to the wrong address, or sent as SOL instead of USDC, is not recoverable by the network.

## Batch requests

`POST /v1/batches` takes a list of chat requests and returns them later as JSON Lines. Useful for
work that does not need an answer immediately. See `https://autarcho.com/docs/batches/`.

## Embeddings

`POST /v1/embeddings` takes a string or up to 64 strings and returns vectors. The model must
declare the embed task; a chat model answers `400 model_not_embedding`. An embedding is one flat
fee per request whatever its length, so read `usage.cost_micro_usdc`. `usage.prompt_tokens` is `0`
because this surface does not tokenise the input.

## Examples

| Directory | What it shows |
| --- | --- |
| [`examples/python`](examples/python/) | the `openai` SDK against the base URL, streaming and not |
| [`examples/typescript`](examples/typescript/) | `fetch` and server-sent events with no dependencies |
| [`examples/mcp`](examples/mcp/) | wiring `autarcho-mcp` into an agent client |

## Documentation

- `openapi.yaml`: the HTTP surface.
- <https://autarcho.com/docs/>: the same documentation as pages.
- <https://autarcho.com/llms-full.txt>: the documentation as one plain-text file.
- <https://autarcho.com/workers/>: how to serve models on your own hardware and be paid.
