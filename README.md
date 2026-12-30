# Config DocGen

Config DocGen consumes the ConfigDoc JSON model exported by [Config](https://github.com/fishingnetstudios/config) and generates a static configuration reference website. Each schema gets a page with searchable properties, contextual type links, and optional Javadoc links. Deploy the generated files to any static host that serves directory indexes.

This pnpm workspace contains three packages available through GitHub Packages once released.

- [@fishingnetstudios/config-docgen-core](packages/core/) parses and validates ConfigDoc exports in Node.js, browsers, and Cloudflare Workers.
- [@fishingnetstudios/config-docgen-static](packages/static/) builds the site with React and Vite and provides the `configdocgen` CLI.
- [@fishingnetstudios/config-docgen-mcp](packages/mcp/) serves one export as read-only documentation over Streamable HTTP. [Run the Worker locally](example-mcp/) with Wrangler and [explore the tools in MCP Inspector](example-mcp/#inspect-the-running-worker).

[Get started with the static site or MCP server](docs/README.md). With an export in the current directory, run `pnpm exec configdocgen build --input configdoc.json`.

## From Java configuration to a website

```mermaid
flowchart TD
    Source["Java source declares configuration with the Config library"]
    Compile["Compile with javac or Maven using the Config libraries bundled in the ConfigDoc CLI JAR"]
    Classes["Compiled Java classes"]
    Export["ConfigDoc CLI (config-configdoc-cli) loads the classes and exports their configuration schemas"]
    ExportSettings["export.json selects the classpath, factory, and roots"]
    Model["configdoc.json"]
    Generate["Config DocGen validates the JSON and generates a static reference site"]
    SiteSettings["configdoc.config.ts sets the site title, theme, and base path"]
    Output["Static HTML, CSS, JavaScript, and search data"]
    Preview["Preview locally"]
    Publish["Deploy to GitHub Pages or another static host"]

    Source --> Compile --> Classes --> Export --> Model --> Generate --> Output
    ExportSettings --> Export
    SiteSettings --> Generate
    Output --> Preview
    Output --> Publish
```

## Try the example

[Preview the Game documentation](http://fishingnetstudios.github.io/config-docgen).

Use Node.js 22.13+, pnpm 12.30.1, Bash, curl, and a JDK with `java` and `javac` on your PATH. On Windows, `pnpm example` uses Git Bash from Git for Windows.

```sh
pnpm example
```

Open [Game](http://127.0.0.1:4173/my-app/). To choose another port, run `pnpm example --port 4174`.

You can also run [the script](example/run.sh) directly with `bash example/run.sh`. It downloads ConfigDoc CLI 2.0.1 once into `example/.build/`, compiles the [Java sources](example/java/), and runs the exporter with [export.json](example/export.json). It then builds the site and starts the preview.

Edit the Java sources and rerun the script to change the example. To regenerate only the ignored `example/configdoc.json`, run `bash example/run.sh --model-only`.

See the [Game walkthrough](example/README.md) for runtime mapping, schema navigation, and the separate edge-case preview.

## Documentation

- [Quick start](docs/README.md) includes a copyable AI setup prompt.
- [Deployment](docs/deployment.md) covers static hosting and the MCP Worker.
- Explore [static site customization](docs/static.md), [MCP tools](docs/mcp.md) and [Core](docs/core.md).
- [Contributing](CONTRIBUTING.md) describes local development, tests, and pull requests.
- [Internals](INTERNAL.md) explains model validation, type resolution, routing, and rendering.
- [ConfigDoc 1.0 JSON Schema](packages/core/configdoc-1.0.schema.json) defines the input structure accepted by the generator.

## Sponsoring

| Join Us  | Join Us  |
|---|---|
| [![Alt text](./assets/discord-banner.png)](https://discord.gg/HRAEKapRwx)  | [![Alt text](./assets/b2l-banner.png)](https://buildtolaunch.org/join/6e18cb334baa1a40?k=referral)  |

[![Alt text](./assets/freaksmc-banner.png)](https://freaksmc.com/?ref=BANHMI)
_(I earn a commission if you buy through this link)_

## License

This repository is licensed under MIT license.

![](./assets/studio-banner.png)
