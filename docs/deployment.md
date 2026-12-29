# Deploy the static site or MCP server

Start with the [local setup](README.md). Review the export for private names, descriptions, validation messages and metadata. Publish only content intended for your audience.

| Target | What to ship | How to update |
| --- | --- | --- |
| [Static site](#publish-the-static-site) | Generated files from `dist/` | Rebuild and replace the site |
| [MCP server](#deploy-the-mcp-server) | Worker with its bundled JSON | Redeploy the Worker |

If you use both, build them from the same export. Give the two Cloudflare Workers distinct names and configuration files if hosting both on Cloudflare.

## Publish the static site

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
2. Adapt the [example publishing workflow](../.github/workflows/example.yml) to your project. Replace its Java compilation and export step with your own, then build with your Pages base path. Set both the branch publishing step and the Pages artifact upload to your output directory. Keep `contents: write` on the job that pushes `gh-pages` and `pages: write` and `id-token: write` on the deploy job.
3. Push to a branch allowed by your `github-pages` environment. On the first successful build, the workflow creates `gh-pages` with an orphan commit containing only the generated site and `.nojekyll`. Later builds append a commit when the output changes and replace the published file tree, including removing deleted pages. The workflow uploads the generated site as a Pages artifact and deploys it in the same run.

If you publish by pushing the generated files yourself, put them at the root of a dedicated `gh-pages` branch with an empty `.nojekyll` file. Start the branch with an orphan commit if it does not exist. Once it exists, select **Deploy from a branch → gh-pages → / (root)** in **Settings → Pages**. A push made with the workflow's `GITHUB_TOKEN` cannot trigger branch-based Pages publishing, so use the artifact deployment above when automating with that token. [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

### Cloudflare Workers static assets

Build for `/` and add a `wrangler.toml` beside the build directory. Replace the Worker name as needed. The static assets configuration serves directory indexes with trailing slashes and requires no Worker script.

```toml
name = "config-docs"
compatibility_date = "2026-12-20"

[assets]
directory = "./dist"
html_handling = "auto-trailing-slash"
```

With Wrangler installed and authenticated, run `pnpm exec wrangler deploy --config wrangler.toml`. Rebuild the site before each deployment. [Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/)

### Vercel and Netlify

Build for `/` when deploying to the host's default domain or a dedicated custom domain. For a Git-connected build, make the exported JSON available before the generator runs. If the export needs Java or private package access, you can build in your own CI environment and deploy the finished files instead.

- **Vercel.** Import the repository and select **Other** as the Framework Preset. Set **Build Command** to `pnpm exec configdocgen build --base / --outDir dist` and **Output Directory** to `dist`. For a project containing only prebuilt static files, leave the build command blank and point the output directory to those files. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build)
- **Netlify.** Connect the repository and set **Build command** to `pnpm exec configdocgen build --base / --outDir dist` and **Publish directory** to `dist`. For a manual deploy, upload the finished `dist` folder with Netlify Drop. [Netlify deploy options](https://docs.netlify.com/deploy/create-deploys/)

### Other static hosts

Copy the output to the document root of a static web server, or to the directory mapped to your configured base path. For object storage behind a CDN, configure directory requests to resolve to their corresponding `index.html` files.

After deployment, open the home page, visit a nested schema URL directly, follow a property fragment, and load `llms.txt` under the deployed base path.

## Deploy the MCP server

1. Start from the [Worker setup](README.md#run-an-mcp-server). Choose a unique Worker name in `wrangler.jsonc`. Keep `nodejs_compat` enabled. The Worker imports the JSON directly and needs no site build.
2. Run `pnpm exec wrangler deploy --config wrangler.jsonc --dry-run` to check the bundle. In CI, install with `pnpm install --frozen-lockfile` and supply the export before bundling.
3. Confirm the entire export can be public. The endpoint has no built-in authentication. For private data, arrange access controls before exposing the Worker.
4. Authenticate Wrangler with your Cloudflare account and run `pnpm exec wrangler deploy --config wrangler.jsonc`. Append `/mcp` to the printed Worker URL.
5. Connect a Streamable HTTP client to that URL. Read `configdoc://overview` and call `get_schema` with `{}`. Check the server name, revision and roots against the intended export.

When the export changes, repeat the bundle check and deployment. Refresh [revision-specific resources](mcp.md#read-records-directly) in clients. Publishing new HTML alone leaves the Worker unchanged.
