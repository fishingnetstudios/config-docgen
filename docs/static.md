# Customize the static site

Start with a [working preview](README.md#build-a-static-site). Save `configdoc.config.ts` beside your export to change the defaults. The CLI builds the site. Import `defineConfig` for configuration and the `/react` entry point for components.

## CLI reference

Run commands through `pnpm exec configdocgen` or put `configdocgen` directly in package scripts. If migrating older scripts, replace the old `configdoc` executable with `configdocgen`.

| Command   | Behavior                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------ |
| `build`   | Validate the export and write a complete static site. Accepts a file or `--input -` for stdin.         |
| `dev`     | Watch files and serve the most recent successful build on 127.0.0.1, port 5173. Requires a file input. |
| `preview` | Serve an existing output directory on 127.0.0.1, port 4173. Run a build first.                         |

| Option            | Meaning                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `-h`, `--help`    | Print usage.                                                                                        |
| `--config <file>` | Load a site configuration. Defaults to `configdoc.config.ts` in the working directory when present. |
| `--input <file>`  | Override the model source for build or development.                                                 |
| `--base <path>`   | Override the deployment path, such as `/game/`. Use the same path for build and preview.            |
| `--outDir <dir>`  | Choose the build destination or preview directory.                                                  |
| `--port <number>` | Select a development or preview port from 1 through 65535.                                          |

CLI flags override configuration values. CLI paths resolve from the working directory. Paths declared in a site config resolve from its directory. Without a config, the working directory supplies the defaults.

## Configure the site

This example uses the [Game export](../example/README.md) and its exploration rules. Adapt overrides to the actual graph, or omit them to use generated names.

```ts
import { defineConfig } from "@fishingnetstudios/config-docgen-static";

export default defineConfig({
  title: "Game configuration",
  input: "./configdoc.json",
  base: "/game/",
  outDir: "./dist",
  publicDir: "./public",
  theme: { preset: "neutral", appearance: "system" },
  roots: [{ index: 0, title: "Game", slug: "game" }],
  schemas: {
    "game.exploration": { title: "Exploration rules", slug: "exploration" },
  },
  javadoc: {
    sources: [
      {
        package: "java.lang",
        base: "https://docs.oracle.com/en/java/javase/21/docs/api/",
        module: "java.base",
      },
    ],
  },
});
```

The defaults are `Configuration`, `./configdoc.json`, `/`, `./dist`, `./public`, Neutral, and system appearance. The example serves the index at `/game/` and Exploration rules at `/game/schemas/exploration/`.

Build and preview with the same config. Open `/game/schemas/exploration/`, then follow the Arena rules link from Arena. The two Java classes share a simple name. To give each a different title, add a `"game.arena.rules"` entry as in the [Game configuration](../example/configdoc.config.ts).

### Names, links, and Javadoc

- Match a root by zero-based `index` or Java binary name in `type`. The first matching root override wins. A root slug also sets the starting segment for its navigation paths.
- Key `schemas` by binary name or canonical property path. For each field, the matching root wins, then the path, then the binary name. See [route selection](../INTERNAL.md#route-selection) for shared and anonymous schemas.
- Explicit slugs can contain letters, digits, underscores, and hyphens in slash-separated segments. Omit leading and trailing slashes. Give each explicit route a unique slug.
- A URL such as `/game/schemas/exploration/?via=game.exploration#friendly-fire` identifies the page, its navigation context, and a property. Copy that URL to preserve the reader's path.
- Type names link to their local schema when available. When both links exist, a small icon previews Javadoc. When only Javadoc is available, the type name opens the preview.
- Javadoc and external HTTP(S) links in site content, including custom slots, open in a fullscreen dialog. The address field and new-tab button use the original URL. If a site blocks embedding or requires additional browser permissions, open it in a new tab. Modified clicks and downloads keep their normal browser behavior.
- Javadoc mappings use the longest matching package prefix. Add `resolve({ name })` inside `javadoc` to return an absolute HTTP(S) URL, `null` to suppress the link, or `undefined` to fall back to mappings. Nested class names use Java's binary form, such as `com.example.Game$Mode`.

### Themes, styles, and assets

Select `neutral` or `butter` with `theme.preset`. Set `theme.appearance` to `system`, `light`, or `dark` for the initial appearance. Readers can change it in the header.

For a custom theme, set `theme: { custom: "./theme.ts" }` and install the Astryx packages imported by the file. Use versions compatible with the installed generator. The module must default-export a theme.

```ts
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export default defineTheme({ name: "game", extends: neutralTheme });
```

Use `styles: ["./site.css"]` for global CSS after the built-in styles. Files under `publicDir` are copied into the output root. Keep public assets separate from generated paths. Each build supplies an [AI-readable index](https://llmstxt.org/) at `<base>llms.txt` with relative links to all generated pages. Supply `public/llms.txt` to replace it when using the default public directory.

### React slots

Declare React and its types directly in a project that authors TSX. Set `slots: { SchemaBefore: "./Notice.tsx" }` and create the module below. A slot can import a colocated CSS Module.

```tsx
import type { SchemaSlotProps } from "@fishingnetstudios/config-docgen-static/react";

export default function Notice({ schema }: SchemaSlotProps) {
  return <p>{schema.properties.length} properties</p>;
}
```

| Props               | Slots                                                                                         | Available data                                     |
| ------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `LayoutSlotProps`   | `HeaderStart`, `HeaderEnd`, `SidebarStart`, `SidebarEnd`, `HomeBefore`, `HomeAfter`, `Footer` | Site manifest, optional current route, and helpers |
| `SchemaSlotProps`   | `SchemaBefore`, `SchemaAfter`                                                                 | Layout props plus the page payload and schema      |
| `PropertySlotProps` | `PropertyBefore`, `PropertyAfter`                                                             | Schema props plus the current property             |

Slots render during static generation and hydration. Access browser APIs in effects or event handlers. Use `useSite()` for layout context and `<Link to={site.base}>` for internal links. The slot helper `resolveBinding(property, [1, 0])` returns a route or `undefined`. Use `await loadSchema(id)` in the browser for another page's payload.

## Troubleshooting

- **Missing schemas or invalid bindings.** Inspect the export's roots, references, and diagnostic paths. Regenerate from Java with the correct runtime classpath. A deliberately unresolved class remains visible as a leaf.
- **Indistinguishable roots.** Give the affected roots distinct slugs by index. Recheck those overrides if the export's root order changes.
- **Missing assets or deep-link failures.** Check the leading and trailing slashes in `base`, rebuild, and verify directory indexes on the host.
- **Stale development preview.** Fix the displayed diagnostic. A failed update preserves the last valid site. Restart after a base-path change or edits to an indirectly imported module that the watcher missed.

See [deployment](deployment.md) for base paths and hosting, or [Core](core.md#follow-binding-paths) for how a property points to another schema.
