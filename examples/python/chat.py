"""Chat against the Autarcho API with the OpenAI SDK.

    pip install -r requirements.txt
    export AUTARCHO_API_KEY=ak_...
    export AUTARCHO_MODEL=<model id from GET /v1/models>
    python chat.py "Name three uses for a shed."

The only difference from OpenAI is the base URL. Everything else, including
streaming, tool calls and response_format, is the same call shape.
"""

import os
import sys

from openai import OpenAI

BASE_URL = os.environ.get("AUTARCHO_BASE_URL", "https://api.autarcho.com/v1")
API_KEY = os.environ.get("AUTARCHO_API_KEY")
MODEL = os.environ.get("AUTARCHO_MODEL")


def main() -> int:
    if not API_KEY or not MODEL:
        print("set AUTARCHO_API_KEY and AUTARCHO_MODEL", file=sys.stderr)
        return 2

    prompt = sys.argv[1] if len(sys.argv) > 1 else "Reply with the single word: ready"

    client = OpenAI(base_url=BASE_URL, api_key=API_KEY)

    # A price ceiling is a per-request guard: the request is refused with 402
    # before any credit is reserved if the model now costs more than this.
    stream = client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=256,
        stream=True,
        extra_body={"max_price_per_token_micro_usdc": 5},
    )

    for chunk in stream:
        delta = chunk.choices[0].delta.content
        if delta:
            print(delta, end="", flush=True)
    print()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
