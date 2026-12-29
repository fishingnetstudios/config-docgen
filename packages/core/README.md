# Config DocGen Core

Read ConfigDoc 1.x exports in Node.js, browsers, or Cloudflare Workers. This ESM package includes TypeScript declarations and a precompiled validator. It has no runtime dependencies and needs no Node.js compatibility flag.

```ts
import { parseDocument } from "@fishingnetstudios/config-docgen-core";

export default {
  async fetch(request: Request) {
    const result = parseDocument(await request.text());
    if (!result.ok) return Response.json(result.diagnostics, { status: 400 });
    return Response.json(result.document.getRoots());
  },
};
```

The parser also accepts a parsed object. See the [document API](https://github.com/fishingnetstudios/config-docgen/blob/main/USAGE.md#public-package-api).
