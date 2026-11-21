# Python

The `openai` SDK, pointed at a different base URL.

```sh
pip install -r requirements.txt
export AUTARCHO_API_KEY=ak_...
export AUTARCHO_MODEL=<model id from GET /v1/models>
python chat.py "Name three uses for a shed."
```

What it demonstrates:

- `base_url` is the only thing that changes; the key goes in `api_key`.
- `stream=True` yields one delta per token, and `delta.content` can be `None` on the first and last
  chunks. A client that prints `delta.content` without the check crashes on both.
- `extra_body={"max_price_per_token_micro_usdc": 5}` sends the per-request price ceiling. It is not
  an OpenAI parameter, so the SDK needs it in `extra_body`; the API refuses the request with
  `402` before reserving credit if the model is priced above it.

Non-streaming is the same call without `stream=True`. `usage.prompt_tokens` will read `0`: the
prompt is not billed, and the field is not a measurement of it.
