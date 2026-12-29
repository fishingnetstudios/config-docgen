# Game MCP Worker

This private workspace project serves the Game export at `/mcp`. It uses the same Java fixture as the static example and runs independently of the site.

## Run locally

Use the [example prerequisites](../README.md#try-the-example). From the repository root, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm example --model-only
pnpm --filter @fishingnetstudios/config-docgen-mcp... run build
pnpm --dir example-mcp dev
```

Connect a Streamable HTTP MCP client to `http://127.0.0.1:8787/mcp` or the address printed by Wrangler with `/mcp` appended. No credentials are needed. Try asking which item kinds the starter kit accepts. See the [tool and resource guide](../packages/mcp/README.md).

Wrangler runs the Worker locally through Miniflare. To run the automated two-client test and check the deployment bundle, use `pnpm --dir example-mcp test` after the build. The test starts its own Worker on an available port. It expects the Game export.

## Inspect the running Worker

Keep Wrangler running in the first terminal. In a second terminal at the repository root, start the Inspector web UI using the example's development dependency. Inspector 2.21.0 requires Node.js `^22.23.4 || ^24.22.1 || >=26.12.1`.

```sh
pnpm --dir example-mcp inspector
```

This runs the local equivalent of `npx @modelcontextprotocol/inspector --web --transport http --server-url http://127.0.0.1:8787/mcp`.

1. Open the Inspector URL printed in the second terminal if the browser does not open automatically. The UI normally listens on port 6274.
2. Select the local **Streamable HTTP** server and connect if needed. The script supplies `http://127.0.0.1:8787/mcp`. If Wrangler picked another port, use its address with `/mcp` appended. Leave Worker authentication empty.
3. In **Tools**, run `get_schema` without arguments to discover the Game root. Try `search_config` with `{"query":"starter-kit"}`, then use the returned `schemaId` and `property` in `explain_property`.
4. In **Resources**, read `configdoc://overview` and compare its roots with the tool result.

Press Ctrl+C in both terminals when finished.

## Use another project

1. Copy `src/index.ts`, `tsconfig.json` and `wrangler.jsonc` to a new project. Keep the `src/` directory. Use `pnpm init` and configure [GitHub Packages](../docs/README.md#prepare-your-project).
2. Once the package is published, run `pnpm add @fishingnetstudios/config-docgen-mcp` and `pnpm add -D wrangler typescript`.
3. Put the export at `src/configdoc.json` and change the import in `src/index.ts` to `./configdoc.json`. Set the MCP server name and version. Choose a unique Worker name in `wrangler.jsonc`.
4. Run `pnpm exec wrangler dev --local` and connect your client. Verify the bundle with `pnpm exec wrangler deploy --dry-run`.

Review the whole document before publishing. The endpoint exposes the export publicly. When ready to publish to your own Cloudflare account, run `pnpm exec wrangler deploy` and append `/mcp` to the deployed URL. Redeploy whenever the export changes.
