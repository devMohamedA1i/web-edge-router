# web-edge-router

Zero-dependency radix router for Fetch-API runtimes (Cloudflare Workers, Bun, Deno, Node) with params and wildcards.
A TypeScript package for browser-first web applications and edge runtimes that runs locally, with a test suite designed to pass completely offline.

## Problem

Edge handlers need fast path matching without framework lock-in. This radix router tries static segments first, then params, then wildcards, with method awareness.

## Quickstart

1. Install:

```bash
npm install
```

2. Route requests:

```ts
import { EdgeRouter } from 'web-edge-router';

const router = new EdgeRouter();
router.get('/users/:id', async (req, params) => Response.json({ id: params.id }));
export default { fetch: (req: Request) => router.handle(req) };
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Routes compile into a segment radix tree keyed by static text with single param and wildcard children. Matching is depth-first static → param → wildcard and checks HTTP method at terminal nodes.

## Usage

```ts
const match = router.match('GET', 'https://example.com/files/a/b');
```

Exports are `EdgeRouter` and `patternFromUrlPattern`.

## License

Apache-2.0. See [LICENSE](LICENSE).
