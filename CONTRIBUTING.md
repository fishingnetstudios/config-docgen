# Contributing to Config DocGen

Read [Internals](INTERNAL.md) for the build pipeline and [the usage guides](docs/README.md) for the public behavior. Open or find an issue before submitting a pull request. Comment on it to coordinate work and request assignment.

## Set up the checkout

Install the [example prerequisites](README.md#try-the-example). Run these commands from the repository root.

```sh
pnpm install
pnpm test
pnpm exec configdocgen dev --config example/configdoc.config.ts
```

Open [Game](http://127.0.0.1:5173/my-app/). Run `pnpm example --model-only` after editing `example/java/` or `example/export.json`. The development server watches the generated JSON. After changing generator source, rerun `pnpm build` and restart the CLI.

## Make a change

- Follow the existing strict TypeScript and NodeNext import conventions. Keep the CLI and Vite build code out of the browser bundle. Preserve the public package entry points described in [the package overview](docs/README.md#public-package-api).
- For model changes, check the exporter's contract first. Update the schema source and regenerate types as described in [Internals](INTERNAL.md#model-validation).
- For UI changes, use the installed Astryx components and theme tokens. Check the relevant API with `pnpm exec astryx component <Component>`. Keep the initial browser render consistent with the generated HTML.
- Use pnpm for dependency changes and include the corresponding lockfile changes. Keep generated output in `lib/` and `example/dist/` out of commits.

## Verify the change

`pnpm test` compiles the Game Java sources, exports the model, regenerates types, compiles all three packages, copies styles, and runs the Cloudflare workerd and Node tests, including the [local MCP client checks and Wrangler dry run](example-mcp/). Add focused regression coverage in `test/` when an existing case misses the behavior. For a faster iteration on one suite, run `pnpm build` followed by `node --test test/model.test.mjs` or `node --test test/site.test.mjs`.

For a site change, exercise the production build too.

```sh
pnpm exec configdocgen build --config example/configdoc.config.ts
pnpm exec configdocgen preview --config example/configdoc.config.ts
```

- Open [a property deep link](http://127.0.0.1:4173/my-app/schemas/storage/?via=game.warehouse%5B%5D.storages#type) directly and through the property tree. Check browser history, keyboard navigation, and scrolling at desktop and mobile widths.
- For Astryx changes, check light and dark appearance and run `pnpm exec astryx doctor --built example/dist` in another terminal.
- For package exports, assets, or dependencies, use `pnpm -r pack --pack-destination <directory>` and test the affected tarballs in a separate pnpm project. Set a pnpm override for `@fishingnetstudios/config-docgen-core` to its local `file:./<core-tarball>` so static or MCP resolves the same build. Confirm the affected imports and run the installed CLI.
- Check formatting with `pnpm exec prettier --check <changed-files>`, substituting the relevant paths. Run `git diff --check` before submitting.

## Pull requests

Link the issue, explain the user-visible outcome, and list the checks you ran. Include reproduction steps for fixes and before-and-after screenshots for visual changes. Update [the usage guides](docs/README.md) for public behavior and [Internals](INTERNAL.md) for architectural or algorithm changes.

## Commit messages

Use `<type>(<scope>): <summary>`. Write a lowercase, present-tense summary without a trailing period. Omit the scope for project-wide changes.

Choose a type from `build`, `ci`, `docs`, `feat`, `fix`, `refactor`, and `test`. Typical scopes include `cli`, `model`, `generator`, `site`, and `example`.

```text
fix(site): preserve the selected path when opening a shared schema
test(model): cover unresolved array components
docs: explain subpath deployment
```

## Releases

Set the package version in the release commit before publishing a GitHub release. The [release workflow](.github/workflows/test-and-publish.yml) tests the tagged commit and publishes to GitHub Packages using the repository's `GITHUB_TOKEN`. Stable releases use the `latest` tag and prereleases use `next`. Each published version must be unique.
