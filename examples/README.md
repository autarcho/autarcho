# Examples

Working integrations against the Autarcho API. Each one is small on purpose: the point is to show
the shape of a call, not to be a library.

The code in this directory is **MIT-licensed**. That licence covers these examples only. The
software that runs the network is proprietary and is not in this repository.

## What every example assumes

| Thing | Value |
| --- | --- |
| Base URL | `https://api.autarcho.com/v1` |
| Auth | `Authorization: Bearer ak_<64 hex>` |
| Model id | the hash from `GET /v1/models`, or an alias for it |
| Billing | per generated token, and per decoded prompt token at the model's input rate |
| Price in force | `GET /model/{hash}/price?for_client=true` |
| Balance | `GET /credits` (authenticated with the key) |

A key needs credit before it can send anything. `POST /deposits/intent?amount=<usdc>` returns a
`solana_pay_url`; the balance appears under the key once the transfer confirms. An unfunded key is
refused with `402 insufficient_quota`, which is the same answer a spent key gets.

## Run one

```sh
export AUTARCHO_API_KEY=ak_...
export AUTARCHO_MODEL=<model id>
```

Then follow the README in the directory you want. All of them read the two variables above, and none
of them ship a key.

## What is deliberately absent

- No retry loops with fixed backoff. Retries need an `Idempotency-Key` to be safe, and a wrong
  example teaches a wrong habit.
- No streaming UI. The TypeScript example prints tokens as they arrive and stops there.
- No wrapper library. A wrapper would go stale; four lines of `fetch` would not.
