# Read a ConfigDoc export with Core

Use Core to build your own reader, check an export in CI or inspect schemas without generating a site. [Configure GitHub Packages](README.md#prepare-your-project), then run `pnpm add @fishingnetstudios/config-docgen-core`. Core ships as ESM with TypeScript declarations and a precompiled validator. It has no runtime dependencies.

## Parse the document

Save this as `inspect.mjs` beside `configdoc.json` and run `node inspect.mjs`. Each root lists its properties in export order.

```js
import { readFile } from "node:fs/promises";
import { parseDocument } from "@fishingnetstudios/config-docgen-core";

const result = parseDocument(await readFile("configdoc.json", "utf8"));
for (const issue of result.diagnostics) {
  console.error(issue.severity, issue.code, issue.path || "(root)", issue.message);
}
if (!result.ok) process.exit(1);

const doc = result.document;
for (const root of doc.getRoots()) {
  for (const property of root.properties) {
    console.log(property.name, doc.getType(property.type));
    for (const rule of doc.getValidations(property)) {
      console.log(rule.message, doc.getType(rule.type));
    }
  }
}
```

Pass JSON text or a parsed object. Core clones object inputs and deeply freezes the validated model exposed as `doc.raw`. In a browser, pass `await response.text()`. In a Worker, pass `await request.text()`. Core alone needs no `nodejs_compat` flag.

## Diagnose a failed import

Check `result.ok` before reading `result.document`. Each diagnostic includes a JSON Pointer in `path`. An empty pointer identifies the document root.

| Code | What to check |
| --- | --- |
| `INVALID_JSON` | Check the JSON syntax or whether the input object can be cloned. |
| `INVALID_STRUCTURE` | Check `formatVersion` and required fields against the [ConfigDoc 1.x schema](../packages/core/configdoc-1.0.schema.json). A Java CLI request is a different file. |
| `BROKEN_REFERENCE` | Look up the referenced ID in the indicated registry. Regenerate the complete export if records are missing. |
| `INVALID_BINDING` | Check each type step. An explicitly unresolved class may remain a leaf but cannot have a binding. |

## Look up records

IDs belong to a single export. Never persist an ID as a stable Java class name. Use the typed IDs from the current document for strict lookups. For a string from a URL or user input, start with a finder.

| Record | Strict lookup (throws `RangeError` on a miss) | Optional lookup (returns `undefined`) |
| --- | --- | --- |
| Schema | `doc.getSchema(id)` | `doc.findSchema(id)` |
| Java type | `doc.getType(id)` | `doc.findType(id)` |
| Validation | `doc.getValidation(id)` | `doc.findValidation(id)` |

`doc.getRoots()` resolves `doc.raw.roots` in order. `doc.getValidations(property)` preserves the property's validation order. These records describe constraints. Core does not execute Java validators.

## Follow binding paths

A binding connects a position inside a Java type to a schema. Append this to `inspect.mjs` to inspect the [Game example](../example/README.md).

```js
const game = doc.getRoots()[0];
const kit = game.properties.find(p => p.name === "starter-kit");
if (kit) {
  const item = doc.resolveBinding(kit, [0]);
  if (item?.kind === "class") console.log(item.shapes);
}
```

| Path | Selected position |
| --- | --- |
| `[]` | The property's own type |
| `[0]` | The first generic argument, such as the item in a list |
| `[1, 0, "component"]` | The array element inside the first argument of a map's value type, as in Game's `missions` |

`resolveBinding` returns the first schema at the exact path or `undefined`. Inspect `property.bindings` to discover available paths. The exported `samePath(a, b)` compares all steps in order. When walking recursively, track visited schema IDs to avoid cycles such as World → portals → destination → World.

The [React slot helper](static.md#react-slots) returns a route for a binding. The [MCP server](mcp.md) exposes the same positions through `resolve_binding`.
