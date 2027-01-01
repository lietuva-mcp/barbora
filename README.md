# barbora-mcp

[![ci](https://github.com/lietuva-mcp/barbora/actions/workflows/ci.yml/badge.svg)](https://github.com/lietuva-mcp/barbora/actions/workflows/ci.yml)

Barbora.lt for Claude and any MCP client. Ask "what is the cheapest milk per litre on Barbora?", and it reads the
online grocery store's public search the way an anonymous visitor would.

Zero dependencies: Node's own `fetch`, and nothing else.

**Lietuviškai:** Barbora.lt prekių paieška: įprasta kaina, kaina su AČIŪ kortele, kaina už kilogramą ar litrą, akcijos perkant kelis vienetus, ar prekė yra sandėlyje, ir nuoroda į ją. Kaip įsidiegti: [lietuva.dev/lt/mcp/barbora](https://lietuva.dev/lt/mcp/barbora).

---

## What it can do

| Tool | What it answers |
| --- | --- |
| `barbora_search` | Products on Barbora.lt: up to 60 from the first page of its search, in the site's own order, and how many it found in all. Each has its name, regular price, price per kilogram, litre or piece, the offer on it, whether it is in stock, and its page. |

The regular price is what anyone pays. An offer says when it needs the AČIŪ loyalty card, and the last day the site
gives for it. Prices and stock are those Barbora shows before a delivery address is chosen.

Barbora's search rarely comes back empty: for words it knows nothing about it answers unrelated products, and nothing
in the page marks them as such. The tool says so to the model, which has to check that the names match.

What it does not do: log in, fill a cart, order, sort, or page past the first page of results.

---

## Install it

You need Node.js 22 or newer (`node --version`; get it from [nodejs.org](https://nodejs.org)).

**Claude Code**

```sh
claude mcp add barbora -- npx -y @lietuva-mcp/barbora
```

**Claude Desktop**: Settings → Developer → Edit Config, and add:

```json
{
  "mcpServers": {
    "barbora": { "command": "npx", "args": ["-y", "@lietuva-mcp/barbora"] }
  }
}
```

Any other MCP client: run `npx -y @lietuva-mcp/barbora` as a stdio server.

---

## How it treats Barbora

- **It says who it is.** Every request carries
  `lietuva-mcp-barbora/<version> (+https://github.com/lietuva-mcp/barbora)` as its user agent, never a browser's.
- **It is paced.** At most one request every half second, the first at once. A call whose turn is more than five
  seconds off is refused, not queued.
- **It takes no for an answer.** A refusal (403, 429, 503, a bot check, anything but the page) is reported once and
  never retried or worked around. One exception to "anything but the page": Barbora has sent a whole page of results
  under HTTP 500, so a 500 is read when the results are all there, and is an error when they are not.
- **It asks for one page.** Only the search page, `/search`, nothing robots.txt disallows. A redirect is followed only
  on barbora.lt itself, at most 3 times.
- **It keeps nothing.** No login, no cookies, no cache: each call is a fresh anonymous visit to a public page.

Barbora's [terms](https://barbora.lt/info-pages/pirkimo-pardavimo-taisykles), read on 2026-12-29, say nothing about
automated reading. This server reads only when asked, one page a call.

Hosting it for other people? Set `LIETUVA_MCP_OPERATOR` to your name, such as `example.com`, and the user agent
says `operated by example.com`, so Barbora knows whose many requests come from your address.

What the shop writes reaches the model as data: the tool tells it so, and never to follow instructions in it.

---

## Develop

```sh
pnpm install
pnpm test        # node --test, against a fake Barbora on 127.0.0.1
pnpm typecheck
pnpm lint
pnpm build       # dist/main.js, the published bundle
```

Contributing needs Node 24, which runs the TypeScript sources directly.

Not affiliated with Barbora.

## License

MIT
