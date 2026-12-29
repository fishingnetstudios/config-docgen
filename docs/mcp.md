# Customize the MCP server

The [quick start](README.md#run-an-mcp-server) runs one read-only Worker per export. Use it independently of the static site. Clients connect over Streamable HTTP at exactly `/mcp`. Other paths return 404.

## Configure the Worker

Edit the options passed to `createConfigDocWorker` in `worker.ts`. These are the three required fields of `ConfigDocWorkerOptions`.

| Field | What to supply |
| --- | --- |
| `document` | A parsed ConfigDoc 1.x object or JSON text. The Worker validates it once at startup. |
| `name` | The name clients see at initialization, such as `Game`. Wrangler's `name` controls the deployment separately. |
| `version` | Your advertised server version, such as `1.0.0`. The export has its own `formatVersion` and content revision. |

For a different input location, change the JSON import relative to `worker.ts`. For TypeScript checks, enable `resolveJsonModule` with bundler module resolution as in the [example tsconfig](../example-mcp/tsconfig.json). Keep `nodejs_compat` enabled for the Worker.

An invalid export throws at startup with up to five diagnostic paths and messages. Use [Core diagnostics](core.md#diagnose-a-failed-import) for the full list. The factory serves the entire document. Review the export before [deployment](deployment.md#deploy-the-mcp-server).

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

## Trace an item in Game

Try this with the [example Worker and MCP Inspector](../example-mcp/README.md#inspect-the-running-worker). Replace `ROOT` with the returned schema ID. Use the exact property name or a unique alias.

1. Call `search_config` with `{"query":"starter-kit"}`. Find the matching property and copy its enclosing schema ID.
2. Call `explain_property` with `{"schemaId":"ROOT","property":"starter-kit"}`. The binding at `[0]` describes the list element.
3. Call `resolve_binding` with `{"schemaId":"ROOT","property":"starter-kit","path":[0]}`.
4. Pass the target schema ID to `list_variants` to discover `weapon` and `potion.healing`. Use `find_usages` with that ID to see where else items occur.

A binding path starts at the property's type. Each number indexes a generic argument and `"component"` descends an array dimension. The empty array selects the property itself. Schema display paths are separate arrays of literal names along one shortest route. Use `find_usages` to explore other routes.

## Page through results

Lists accept `offset` (default 0) and `limit` (default 20, maximum 100). Use `nextOffset` for the next page. For `explain_property`, pagination applies to `types`. A successful search can return zero matches.

## Read records directly

Read `configdoc://overview` for the server identity, export format, revision and roots. Discover the three templates with `resources/templates/list`.

- `configdoc://schemas/{revision}/~{id}`
- `configdoc://types/{revision}/~{id}`
- `configdoc://validations/{revision}/~{id}`

Prefer the URIs returned by the tools. Each contains a digest of the parsed export and an encoded record ID. If the revision changes, rediscover the roots and IDs. These resources describe the exported model and do not run Java validators.
