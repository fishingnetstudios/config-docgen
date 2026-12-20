# Config DocGen

Config DocGen consumes the ConfigDoc JSON model exported by [FishingNet Studios Config](https://github.com/fishingnetstudios/config) and generates a static configuration reference website. Each schema gets a page with searchable properties, contextual type links, and optional Javadoc links. Deploy the generated files to any static host that serves directory indexes.

Install the scoped package using GitHub Packages. See [Usage](USAGE.md#install-the-generator). With an export in the current directory, run `pnpm exec configdocgen build --input configdoc.json`.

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

- [Usage](USAGE.md) covers setup, a copyable AI editor prompt, site customization, and deployment.
- [Contributing](CONTRIBUTING.md) describes local development, tests, and pull requests.
- [Internals](INTERNAL.md) explains model validation, type resolution, routing, and rendering.
- [ConfigDoc 1.0 JSON Schema](configdoc-1.0.schema.json) defines the input structure accepted by the generator.
