# MCP

`autarcho-mcp` is a thin client over the same `/v1` surface, published to npm and listed in the
official MCP registry as `io.github.czeti/autarcho-mcp`. It exposes four tools to an agent client:

| Tool | What it does |
| --- | --- |
| `list_models` | models available to the key |
| `get_price` | the price in force for a model, read without the key |
| `chat_completion` | one completion, capped at 2048 generated tokens |
| `get_balance` | the credit available to the key |

```sh
export AUTARCHO_API_KEY=ak_...
npx -y autarcho-mcp
```

`AUTARCHO_BASE_URL` is optional and defaults to `https://api.autarcho.com/v1`.

## Wiring it into a client

Most MCP clients take a JSON block. The shape below is the common one; the exact key names depend on
the client.

```json
{
  "mcpServers": {
    "autarcho": {
      "command": "npx",
      "args": ["-y", "autarcho-mcp"],
      "env": { "AUTARCHO_API_KEY": "ak_..." }
    }
  }
}
```

Claude Code, OpenCode, Continue and the other clients documented at <https://autarcho.com/docs/>
all accept that structure, sometimes under a `mcp` key rather than `mcpServers`.

## The distinction that matters

**This makes Autarcho available as tools. It does not make Autarcho a model backend.**

The inference API speaks OpenAI's chat-completions shape. Claude Code and other Anthropic-format
clients speak a different one, so pointing such a client at `https://api.autarcho.com/v1` as a
model provider will not work; an MCP server is the supported path, and a translating proxy would be
a separate piece of software that this repository does not contain.

Both are useful, and they answer different questions:

- Can my agent call Autarcho? Yes, through this server.
- Can I use Autarcho instead of Claude as this tool's model? Not directly, and anything that
  says otherwise is selling you a proxy.

## Limits

- `max_tokens` defaults to 256 and is capped at 2048 in the tool layer, because billing is per
  generated token and an agent will pass whatever number it saw in a schema.
- `get_price` does not send the key: the price route is public and cacheable, and sending a
  credential to a public route buys nothing.
- The server keeps no state and touches no money path.
