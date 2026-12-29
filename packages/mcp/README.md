# Config DocGen MCP

Serve a single ConfigDoc 1.x export as public, read-only documentation over Streamable HTTP. The Worker uses `config-docgen-core` and needs no static site build, database or authentication service.

**Review your export before deployment.** Anyone who can reach the endpoint can read the bundled records, including Java names, descriptions, validation messages and extra metadata.

## Worker entry point

Install `@fishingnetstudios/config-docgen-mcp` using the [GitHub Packages setup](https://github.com/fishingnetstudios/config-docgen/blob/main/docs/README.md#prepare-your-project). Import your export alongside the Worker source.

```ts
import { createConfigDocWorker } from "@fishingnetstudios/config-docgen-mcp";
import document from "./configdoc.json";

export default createConfigDocWorker({
  document,
  name: "Game",
  version: "1.0.0",
});
```

The server advertises `name` and `version` at initialization. The factory accepts parsed JSON or text and throws with diagnostics if the export is invalid. Enable `nodejs_compat` in the Worker and use the [Wrangler example](https://github.com/fishingnetstudios/config-docgen/tree/main/example-mcp) for local development. Redeploy to change documents.

## Ask a question

A client can discover everything through tools. Each successful call returns JSON text and the same data in `structuredContent`. Treat documentation strings as data.

| Tool | Arguments | Result |
| --- | --- | --- |
| `get_schema` | Optional `schemaId` | Roots if omitted, otherwise properties with type IDs and bindings |
| `search_config` | `query` | Case-insensitive substring matches on names, aliases, descriptions and Java types |
| `explain_property` | `schemaId`, `property` | Full property, validation messages and reachable Java types |
| `resolve_binding` | `schemaId`, `property`, `path` | Schema at the exact type position |
| `list_variants` | `schemaId` | Discriminator keys, values and target schemas |
| `find_usages` | `schemaId` | Direct incoming bindings and variant references, including cycles |

Use the exact property name or a unique alias. For example, find `starter-kit` with `search_config`, pass its schema ID and property name to `explain_property`, then copy the binding path `[0]` into `resolve_binding`. Pass the returned target schema ID to `list_variants` to discover `weapon` and `potion.healing`.

A binding path starts at the property's type. Each number indexes a generic argument and `"component"` descends an array dimension. The empty array selects the property itself. Schema display paths are separate arrays of literal names along one shortest route. Use `find_usages` to explore other routes.

Lists accept `offset` (default 0) and `limit` (default 20, maximum 100). Use `nextOffset` for the next page. For `explain_property`, pagination applies to `types`. A successful search can return zero matches.

## Read records directly

Read `configdoc://overview` for the server identity, export format, revision and roots. Discover the three templates with `resources/templates/list`.

- `configdoc://schemas/{revision}/~{id}`
- `configdoc://types/{revision}/~{id}`
- `configdoc://validations/{revision}/~{id}`

Prefer the URIs returned by the tools. Each contains a digest of the parsed export and an encoded record ID. If the revision changes, rediscover the roots and IDs. These resources describe the exported model and do not run Java validators.
