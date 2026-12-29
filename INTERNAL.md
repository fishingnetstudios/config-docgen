# Config DocGen internals

The Java exporter scans compiled classes and resolves effective configuration schemas. The generator starts at the JSON boundary. All information used to render a property comes from the export, the site configuration, and site extensions. This lets a documentation build run independently of the application's classpath.

## Architecture

Paths in this table are relative to `packages/`.

| Source                                                                                         | Responsibility                                                                            |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `static/src/cli.ts`                                                                            | Parse `configdocgen` arguments, run builds, and serve development and preview requests    |
| `static/src/index.ts`                                                                          | Define the public site configuration, override types, and supported slots                 |
| `core/src/index.ts`                                                                            | Parse the export, validate references, and expose immutable registry lookups              |
| `static/src/generator/graph.ts`                                                                | Build the reachable graph, routes, per-page data, and search rows                         |
| `static/src/generator/build.ts`                                                                | Load configuration, invoke Vite, render HTML, and publish output                          |
| `static/src/generator/llms.ts`                                                                 | Render the AI-readable site index                                                         |
| `static/src/site/data.ts`                                                                      | Define the manifest, page, search, and render contracts shared by both builds             |
| `static/src/site/entry-server.ts` and `static/src/site/entry-client.tsx`                       | Render React to HTML and hydrate it in the browser                                        |
| `static/src/site/Site.tsx`, `static/src/site/navigation.ts`, and `static/src/site/components/` | Manage the shell, resolve routes, and render the reference, tree, breadcrumbs, and search |
| `static/src/site/slots.tsx`                                                                    | Expose typed extension points and React context                                           |

Static depends on core through the pnpm workspace. Core owns the document API and static exposes configuration and React APIs. Node-only code stays behind the CLI. The internal manifest and payload files are build artifacts. External tools should consume the versioned ConfigDoc export.

## Model validation

The input is a ConfigDoc 1.x document. Its `formatVersion` evolves independently of the Java CLI request's `configVersion` and the npm package version. The [local JSON Schema](packages/core/configdoc-1.0.schema.json) is provisional, derived from the Java project's ConfigDoc guide and Warehouse export. Keep it aligned with the exporter.

1. `parseDocument` parses text or clones an object. Failures return `INVALID_JSON`.
2. Ajv checks structure and the version pattern. It reports all structural errors using instance paths.
3. The reader freezes the model and validates references across roots, schemas, shapes, types, generic declarations, and validations. A missing registry entry yields `BROKEN_REFERENCE`.
4. The reader walks each binding path against the property's type. A step that cannot be followed, or a binding ending at an unresolved class, yields `INVALID_BINDING`.

A valid document has separate schema, type, and validation registries. Their branded IDs are local to that export. Properties are the effective list produced by Java. The generator preserves its order. Validation messages resolve through shared IDs. Build graph construction additionally requires at least one root.

From `packages/core`, edit `scripts/schema.mjs` and run `node scripts/schema.mjs`. Review the JSON diff, then run `pnpm build` from the workspace root. The build uses `scripts/generate.mjs` to derive types and brand references in `packages/core/src/generated.ts`. The script also precompiles Ajv validation and bundles its helpers as ESM. Core has no runtime dependencies. The workerd test loads the compiled modules with no Node compatibility flags. When adopting a canonical upstream schema, reconcile the generation script and fixtures before regenerating.

## Type resolution and linking

Three coordinates serve different purposes.

| Coordinate      | Example              | Meaning                                     |
| --------------- | -------------------- | ------------------------------------------- |
| Binding path    | `[1, 0]`             | Position inside a property's Java type      |
| Navigation path | `warehouse.storages` | Sequence of configuration edges from a root |
| URL fragment    | `#type`              | Property on the destination page            |

### Resolve a type position

Consider a property declared as `Map<String, List<Warehouse>>`. Start with the property's type ID. Step `1` selects the map value type, then step `0` selects the list element. A binding at `[1, 0]` supplies the schema ID for that occurrence of `Warehouse`. Another property can bind the same Java type to a different schema.

An empty path targets the property type itself. Numbers select zero-based generic arguments. The string `"component"` descends one array dimension. For `List<Warehouse[]>`, the element class is at `[0, "component"]`. In the Warehouse fixture, `storages` uses `["component"]`.

The reader and slot helper compare paths by length and exact steps. The first matching property binding determines the target. The reader returns the schema and the slot helper returns the route. A missing binding leaves the type without a schema link. The generator never infers a binding from a coincidentally matching class name.

### Collect and render types

Each page includes the schema's class type when present, property types, and validation types. Collection registers a type before following references. It descends array components, raw types, generic arguments, owners, wildcard bounds, and variable bounds. For a variable it also collects declaration metadata, including parameter and return types where applicable. Registering first terminates recursive bounds.

The React renderer keeps a branch-local list of visited types and displays an ellipsis on recursion. It appends binding steps for array components and generic arguments. Raw names and wildcard bounds retain the current position. An explicitly unresolved class displays its name and unresolved status.

For a bound position, the visible name links to its schema. An edge matching the destination and property label extends the current navigation context. Otherwise the renderer uses the destination's bare route. A separate icon links to Javadoc when available.

### Resolve Javadoc

The build calls the custom resolver with the binary name of each included class or enum. A URL wins, `null` disables linking, and `undefined` enables package lookup. The longest matching prefix ending at a package boundary wins. The generator appends an optional module directory, converts package dots to slashes and nested-class dollar signs to dots, and adds `.html`. It accepts absolute HTTP and HTTPS URLs.

For example, `java.util.Map$Entry` with module `java.base` contributes `java.base/java/util/Map.Entry.html` under the selected Javadoc base.

## Route selection

1. Build directed edges from property bindings and discriminator-to-shape mappings. Property names are URL-encoded, including literal dots. When a property has multiple bindings, append its binding position in brackets to distinguish the edges. A shape edge uses the encoded discriminator name and value joined by `=`.
2. Identify roots by explicit root slug, Java binary name, or an anonymous fingerprint. The fingerprint hashes sorted pairs of property names and recursive Java type signatures. Reordering properties preserves it. Indistinguishable roots require distinct slugs selected by root index.
3. Sort roots by key and traverse breadth-first, sorting outgoing edges by label. The first visit selects a deterministic shortest path. Visited schemas are skipped during expansion, so cycles terminate and shared schemas receive one page. Only reachable schemas get routes.
4. Use the binary name as identity when unique. Otherwise combine the binary name and canonical path. Merge overrides in increasing priority from binary name to canonical path to root override.
5. Reserve explicit slugs first. Derive automatic slugs from the simple Java name or dictionary title, including the fingerprint for anonymous roots. For collisions, append the first 12 hexadecimal characters of SHA-256 over the identity to generated slugs. Reject remaining ambiguity.

The route is `<base>schemas/<slug>/`. The query parameter `via` records how the reader reached it. The browser verifies each path segment and final schema, then falls back to the canonical path for missing or stale context. Property fragments use encoded property names. A recursive link can point to an existing page without expanding the sidebar forever.

## Rendering and publication

Vite builds a server renderer and a browser module using the same theme and slot components. The generator writes one `index.html` for the site and one per reachable schema. Each page embeds its initial payload and a manifest URL. Escaping less-than signs in the serialized state keeps embedded data inside its script element.

- The manifest contains routes, titles, property anchors, edges, payload URLs, and the search URL. A hash of the serialized content names each data file.
- The client fetches the manifest before hydration. On failure it leaves the pre-rendered HTML accessible and offers a reload action. Subsequent navigation fetches and caches page payloads. A request counter prevents older responses from replacing a newer selection.
- Search checks titles and property names in the manifest. Dotted queries also match paths. Opening search loads the separate index containing aliases, descriptions, type names, and validation messages. Results group paths by schema and property. Path enumeration tracks ancestors per branch, so distinct routes to a shared node survive. Highly connected graphs can still have many paths.
- The public directory supplies static assets. An author-provided `llms.txt` takes priority. Otherwise the generator writes relative links to the index and every schema. HTML advertises the file using `rel="describedby"`.

Production builds stage the entire output in a sibling directory. The publisher checks destination ownership using the `.configdoc` marker for nonempty outputs, moves the old output aside, and attempts to restore it if replacement fails.

## Development and preview

Development serializes rebuilds and serves the last successful directory. The watcher tracks the config, model, public directory, and explicitly declared slot, stylesheet, and custom theme files. Server-sent events deliver diagnostics and route changes. A unique identity match preserves the active page across slug changes. Removed or ambiguous identities send the reader to the index.

Preview serves an existing directory. Both servers honor the configured base path, serve directory indexes, and return HTTP 404 for missing files. Use the [contributor checks](CONTRIBUTING.md#verify-the-change) when changing these behaviors.
