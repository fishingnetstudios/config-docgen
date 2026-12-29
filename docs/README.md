# Get started with Config DocGen

[Config](https://github.com/fishingnetstudios/config) is a Java library for reading and writing application configuration. You define your configuration in Java classes. The [ConfigDoc CLI](https://github.com/fishingnetstudios/config/blob/main/docs/ConfigDocCLI.md) scans those compiled classes and exports their schemas to `configdoc.json`.

Config DocGen is a pnpm workspace of npm packages that turn `configdoc.json` into a searchable static site, a read-only Model Context Protocol (MCP) server, or both. The site and server use the same export independently. Neither needs Java at runtime.

> [!TIP]
> [Config setup with Maven](https://github.com/fishingnetstudios/config#maven) · [Config setup with Gradle](https://github.com/fishingnetstudios/config#gradle)
>
> [ConfigDoc CLI usage](https://github.com/fishingnetstudios/config/blob/main/docs/ConfigDocCLI.md) · [Download the ConfigDoc CLI](https://github.com/fishingnetstudios/config/releases)

| Start here | Go deeper |
| --- | --- |
| [Build a static site](#build-a-static-site) | [Customize pages, links and themes](static.md) |
| [Run an MCP server](#run-an-mcp-server) | [Configure the Worker and query the model](mcp.md) |
| [Set up with an AI agent](#set-up-with-an-ai-agent) | [Deploy the site or server](deployment.md) |
| [Export from Java](#export-from-java) | [Read the model with Core](core.md) |

## Set up with an AI agent

Paste this prompt into a coding agent with access to your project.

```text
Help me set up Config DocGen. Read the repository instructions and existing
scripts. Consult https://github.com/fishingnetstudios/config-docgen/docs
or https://github.com/fishingnetstudios/config-docgen/tree/main/docs
if the first link doesn't open. Start with docs/README.md.

Find my ConfigDoc export (usually configdoc.json). Ask whether I want
a static site, an MCP server, or both. If the export is missing, identify
the Java export step or ask for the file. Keep the export intact.

Follow the selected guides. Reuse the project's package setup and scripts.
Keep registry credentials in the environment. Install only what is needed.
If I choose both, use one export for both integrations.

For the site, confirm the base path, choose a dedicated output directory,
and add build, preview and dev scripts. Build and check the home page,
a direct schema link, a property anchor, search and llms.txt.
For MCP, configure the Worker and run Wrangler locally. Connect over
Streamable HTTP at /mcp and call get_schema with no arguments.
Report the files changed, commands, local URLs and any failed checks.
Stop before deployment.
```

## Prepare your project

Use Node.js 22.13+ and pnpm. Place `configdoc.json` in the project root. If you need to generate it, [export from Java](#export-from-java) first.

The install commands below assume the packages have been published. To try a checkout instead, follow the [Game example](../README.md#try-the-example) or [local MCP walkthrough](../example-mcp/README.md). For local package builds, see [Contributing](../CONTRIBUTING.md#verify-the-change).

Run `pnpm init` if you have no `package.json`. Add these lines to the project's `.npmrc`.

```ini
@fishingnetstudios:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Set `NODE_AUTH_TOKEN` in your environment to a GitHub personal access token (classic) with `read:packages` and access to the package. Keep the token value in your environment or CI secrets. In GitHub Actions, a workflow can use its `GITHUB_TOKEN` when the workflow's repository has read access to the package. [GitHub Packages npm registry guide](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry)

## Build a static site

First [prepare your project](#prepare-your-project), then run these commands from its root. Reserve `dist/` for generated files. Each successful rebuild replaces that directory.

```sh
pnpm add -D @fishingnetstudios/config-docgen-static
pnpm exec configdocgen build
pnpm exec configdocgen preview
```

Open [the preview](http://127.0.0.1:4173/), select a schema and reload a property link. Use `pnpm exec configdocgen dev` while editing. See [static site customization](static.md) for a different input, output directory or base path.

## Run an MCP server

[Prepare your project](#prepare-your-project) if you skipped the site setup. Use a second terminal if the site preview is running. Install the Worker factory and local tooling.

```sh
pnpm add @fishingnetstudios/config-docgen-mcp
pnpm add -D wrangler typescript
```

Save `worker.ts` beside `configdoc.json`.

```ts
import { createConfigDocWorker } from "@fishingnetstudios/config-docgen-mcp";
import document from "./configdoc.json";

export default createConfigDocWorker({ document, name: "Game", version: "1.0.0" });
```

Save `wrangler.jsonc` in the same directory.

```json
{
  "name": "game-config-mcp",
  "main": "worker.ts",
  "compatibility_date": "2026-06-11",
  "compatibility_flags": ["nodejs_compat"]
}
```

Run `pnpm exec wrangler dev --local`. Connect a Streamable HTTP client to `http://127.0.0.1:8787/mcp` without credentials. If Wrangler prints another address, append `/mcp` to that address. Call `get_schema` with `{}` to see your roots.

[Explore the MCP tools](mcp.md) or [deploy either integration](deployment.md). Review the export before publishing. The Worker exposes the whole document without authentication.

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

For Gradle, supply the compiled classes or ordinary JARs and resolved runtime dependencies. Paths in the Java request resolve from the request file's directory. Transfer the resulting `configdoc.json` to the documentation project if it lives in another repository. See the [Java CLI guide](https://github.com/fishingnetstudios/config/blob/main/docs/ConfigDocCLI.md) for discovery, custom factories, and relocation.

## Public package API

- `@fishingnetstudios/config-docgen-static` exports site configuration types, `defineConfig`, and the slot names.
- `@fishingnetstudios/config-docgen-static/react` exports the React slot types and helpers.
- `@fishingnetstudios/config-docgen-mcp` exports `createConfigDocWorker` and `ConfigDocWorkerOptions`.
- `@fishingnetstudios/config-docgen-core` reads the model independently of the site. Build operations run through the CLI.
