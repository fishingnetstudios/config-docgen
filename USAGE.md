# Build a configuration reference with Config DocGen

[Config](https://github.com/fishingnetstudios/config) exports the effective configuration schemas of a compiled Java application. Config DocGen turns that portable JSON file into HTML, CSS, JavaScript, and data files. A documentation repository can build the site using just the export, Node.js, and pnpm.

## Install the generator

Use Node.js 22.13+ and pnpm. After the first release is published to GitHub Packages, add this registry configuration to the documentation project's `.npmrc`.

```ini
@fishingnetstudios:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Set `NODE_AUTH_TOKEN` in your environment to a GitHub personal access token (classic) with `read:packages` and access to the package. Keep the token value in your environment or CI secrets. In GitHub Actions, a workflow can use its `GITHUB_TOKEN` when the workflow's repository has read access to the package. [GitHub Packages npm registry guide](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry)

```sh
# Run pnpm init first if this directory has no package.json.
pnpm add -D @fishingnetstudios/config-docgen-static
pnpm exec configdocgen --help
```

The executable is `configdocgen`. Update scripts that called the earlier site generator binary `configdoc`. For local package verification before a release, see [Contributing](CONTRIBUTING.md#verify-the-change).

## Build your first site

Place your export at `configdoc.json` in the documentation project. To try the generator before exporting an application, copy the Warehouse fixture from `example/configdoc.json` in the generator checkout.

```sh
pnpm exec configdocgen build
pnpm exec configdocgen preview
```

Open [the local preview](http://127.0.0.1:4173/). Select a schema, follow a linked type, and reload a property link. The generated site is in `dist/`. Use `pnpm exec configdocgen dev` while editing the inputs.

## Setup prompt for an AI coding editor

Paste this into an agent with access to your documentation project. Replace the bracketed values as needed.

```text
Set up a static Java configuration reference in this repository using pnpm and
Config DocGen. Read the repository instructions and existing package scripts first.

ConfigDoc JSON export: [./configdoc.json]
Site title: [Game configuration]
Deployment base path: [/]

Check that the supplied export exists and has formatVersion, roots, schemas,
types and validations. If it is missing, identify the Java export step or ask
for the file. Keep the exported model intact.

Configure the @fishingnetstudios scope for GitHub Packages using the .npmrc
settings in the usage guide. Use NODE_AUTH_TOKEN from the environment. Install
@fishingnetstudios/config-docgen-static as a dev dependency if needed. Use defineConfig
from that package in configdoc.config.ts with the supplied input, title and base,
Neutral theme, system appearance and a dedicated output directory.
Preserve unrelated project files and scripts. Add docs:dev, docs:build and
docs:preview scripts using configdocgen dev, build and preview respectively.

Run the build and preview. Verify the index, a direct schema URL, a property
anchor, search and llms.txt under the configured base. Report the commands,
output path and any diagnostics. Leave deployment for a separate request.
```

## Export from Java

Skip this step when the Java build already supplies the model. The Java CLI request and the exported model are separate JSON documents. The request uses `configVersion`, and the export uses `formatVersion`. The TypeScript site configuration comes later.

For a Maven application, run the following from the application root.

```sh
mvn compile dependency:build-classpath -Dmdep.outputFile=target/classpath.txt
```

Save the following Java CLI request as `export.json`. Change the root class to your configuration class.

```json
{
  "configVersion": "1.0",
  "classpath": {
    "inputs": ["target/classes"],
    "dependencies": [{ "classpathFile": "target/classpath.txt" }]
  },
  "discovery": { "roots": ["com.example.GameConfig"] },
  "output": { "file": "configdoc.json" }
}
```

Download the standalone JAR from [Config releases](https://github.com/fishingnetstudios/config/releases) and use its actual path in place of `tools/configdoc.jar`.

```sh
java -jar tools/configdoc.jar --config export.json
```

For Gradle, supply the compiled classes or ordinary JARs and resolved runtime dependencies. Paths in the Java request resolve from the request file's directory. Transfer the resulting `configdoc.json` to the documentation project if it lives in another repository. See the Java project's `docs/ConfigDocCLI.md` for discovery, custom factories, and relocation.

## CLI reference

Run commands through `pnpm exec configdocgen` or put `configdocgen` directly in package scripts.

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

This example assumes a root with a property named `storages`. Adapt overrides to the actual graph, or omit them to use generated names.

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
    "game.storages": { title: "Storage settings", slug: "storage" },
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

The defaults are `Configuration`, `./configdoc.json`, `/`, `./dist`, `./public`, Neutral, and system appearance. The example serves the index at `/game/` and Storage at `/game/schemas/storage/`.

### Names, links, and Javadoc

- Match a root by zero-based `index` or Java binary name in `type`. The first matching root override wins. A root slug also sets the starting segment for its navigation paths.
- Key `schemas` by binary name or canonical property path. Path settings override type settings, followed by the matching root settings. See [route selection](INTERNAL.md#route-selection) for shared and anonymous schemas.
- Explicit slugs can contain letters, digits, underscores, and hyphens in slash-separated segments. Omit leading and trailing slashes. Give each explicit route a unique slug.
- A URL such as `/game/schemas/storage/?via=game.storages#type` identifies the page, its navigation context, and a property. Copy that URL to preserve the reader's path.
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

## Serve documentation through MCP

Use the [Worker factory](packages/mcp/) to serve a single public ConfigDoc export without generating a static site. The [example project](example-mcp/) includes Wrangler settings and MCP client tests.

## Public package API

For a standalone parser, configure the [GitHub Packages registry](#install-the-generator) and run `pnpm add @fishingnetstudios/config-docgen-core`. Core ships as ESM with TypeScript declarations and zero runtime dependencies. In a Cloudflare Worker, pass `await request.text()` to `parseDocument`. The validator is precompiled and works without `nodejs_compat`.

- `@fishingnetstudios/config-docgen-static` exports site configuration types, `defineConfig`, and the slot names.
- `@fishingnetstudios/config-docgen-static/react` exports the React slot types and helpers.
- `@fishingnetstudios/config-docgen-mcp` exports `createConfigDocWorker` and `ConfigDocWorkerOptions`.
- `@fishingnetstudios/config-docgen-core` reads the model independently of the site. Build operations run through the CLI.

```ts
import { readFile } from "node:fs/promises";
import { parseDocument } from "@fishingnetstudios/config-docgen-core";

const result = parseDocument(await readFile("configdoc.json", "utf8"));
if (result.ok) {
  const doc = result.document;
  for (const root of doc.getRoots()) {
    for (const property of root.properties) {
      console.log(property.name, doc.getType(property.type));
    }
  }
} else {
  console.error(result.diagnostics);
}
```

The reader accepts JSON text or a parsed object. Use `raw` for read-only access. Strict getters take branded IDs from this document and throw for missing entries. Optional finders accept strings and return `undefined` on a miss. The document's `resolveBinding` returns a schema, while the React helper returns its route.

## CI and deployment

Commit the generator dependency, config, and pnpm lockfile. In a clean checkout with the export available, run `pnpm install --frozen-lockfile` and `pnpm exec configdocgen build`. For a Bash pipeline, omit `output.file` from the Java request so the exporter writes JSON to stdout.

```bash
set -o pipefail
java -jar tools/configdoc.jar --config export.json | pnpm exec configdocgen build --input -
```

Publish the contents of the dedicated output directory after a successful build. A successful rebuild replaces the entire directory. Existing nonempty destinations must contain the generator's `.configdoc` marker.

### Build for the public URL

Use `/` when the documentation is served at the root of a domain. For a project site at `https://OWNER.github.io/REPOSITORY/`, use `/REPOSITORY/`. Set `base` in `configdoc.config.ts` or override it when building.

```sh
pnpm exec configdocgen build --base /REPOSITORY/ --outDir dist
```

Publish the contents of the output directory at the configured base path. For example, GitHub Pages mounts a project site under the repository name, so `dist/index.html` goes at the root of the Pages artifact or publishing branch. Use `--base /` in the command for a root deployment. Configure the host to serve each directory's own `index.html` and avoid a catch-all rewrite to the home page.

### GitHub Pages

1. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the publishing source.
2. Adapt the [example publishing workflow](.github/workflows/example.yml) to your project. Replace its Java compilation and export step with your own, then build with your Pages base path. Set both the branch publishing step and the Pages artifact upload to your output directory. Keep `contents: write` on the job that pushes `gh-pages` and `pages: write` and `id-token: write` on the deploy job.
3. Push to a branch allowed by your `github-pages` environment. On the first successful build, the workflow creates `gh-pages` with an orphan commit containing only the generated site and `.nojekyll`. Later builds append a commit when the output changes and replace the published file tree, including removing deleted pages. The workflow uploads the generated site as a Pages artifact and deploys it in the same run.

If you publish by pushing the generated files yourself, put them at the root of a dedicated `gh-pages` branch with an empty `.nojekyll` file. Start the branch with an orphan commit if it does not exist. Once it exists, select **Deploy from a branch → gh-pages → / (root)** in **Settings → Pages**. A push made with the workflow's `GITHUB_TOKEN` cannot trigger branch-based Pages publishing, so use the artifact deployment above when automating with that token. [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

### Cloudflare Workers

Build for `/` and add a `wrangler.toml` beside the build directory. Replace the Worker name as needed. The static assets configuration serves directory indexes with trailing slashes and requires no Worker script.

```toml
name = "config-docs"
compatibility_date = "2026-12-20"

[assets]
directory = "./dist"
html_handling = "auto-trailing-slash"
```

With Wrangler installed and authenticated, run `pnpm exec wrangler deploy`. Rebuild the site before each deployment. [Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/)

### Vercel and Netlify

Build for `/` when deploying to the host's default domain or a dedicated custom domain. For a Git-connected build, make the exported JSON available before the generator runs. If the export needs Java or private package access, you can build in your own CI environment and deploy the finished files instead.

- **Vercel.** Import the repository and select **Other** as the Framework Preset. Set **Build Command** to `pnpm exec configdocgen build --base / --outDir dist` and **Output Directory** to `dist`. For a project containing only prebuilt static files, leave the build command blank and point the output directory to those files. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build)
- **Netlify.** Connect the repository and set **Build command** to `pnpm exec configdocgen build --base / --outDir dist` and **Publish directory** to `dist`. For a manual deploy, upload the finished `dist` folder with Netlify Drop. [Netlify deploy options](https://docs.netlify.com/deploy/create-deploys/)

### Other static hosts

Copy the output to the document root of a static web server, or to the directory mapped to your configured base path. For object storage behind a CDN, configure directory requests to resolve to their corresponding `index.html` files.

After deployment, open the home page, visit a nested schema URL directly, follow a property fragment, and load `llms.txt` under the deployed base path.

## Troubleshooting

- **Missing schemas or invalid bindings.** Inspect the export's roots, references, and diagnostic paths. Regenerate from Java with the correct runtime classpath. A deliberately unresolved class remains visible as a leaf.
- **Indistinguishable roots.** Give the affected roots distinct slugs by index. Recheck those overrides if the export's root order changes.
- **Missing assets or deep-link failures.** Check the leading and trailing slashes in `base`, rebuild, and verify directory indexes on the host.
- **Stale development preview.** Fix the displayed diagnostic. A failed update preserves the last valid site. Restart after a base-path change or edits to an indirectly imported module that the watcher missed.
