# AGENTS.md

## Project scope

- Config DocGen is a pnpm workspace that turns ConfigDoc JSON exports from the Java tool into standalone static reference sites. Use strict TypeScript, Vite, React, and the pnpm version pinned in `package.json`.
- Keep the generated site deployable on a static host at the configured base path. Deep links and property anchors must work on direct visits. Use client-side navigation to enhance the pre-rendered pages.

## Code and package boundaries

- Keep the executable in `packages/static/src/cli.ts` and the public configuration API in `packages/static/src/index.ts`. The supported library entry points are `@fishingnetstudios/config-docgen-static`, `@fishingnetstudios/config-docgen-core`, `@fishingnetstudios/config-docgen-static/react`, and `@fishingnetstudios/config-docgen-mcp`. Keep build operations internal to the CLI.
- Keep the MCP Worker factory in `packages/mcp/` and the private Wrangler example in `example-mcp/`. Serve the export through core independently of static. Exercise the endpoint locally with `pnpm --dir example-mcp test` after building and generating the Game model.
- Put JSON parsing and validation in `packages/core/src/` (no Node APIs or runtime code generation), Node-only generation and Vite orchestration in `packages/static/src/generator/`, and React, navigation, and browser-safe payload types in `packages/static/src/site/`. Keep Node APIs out of browser modules. Use relative imports with the repository's NodeNext file extension conventions.
- Give substantial UI features their own component files. Keep state with its owner and keep the server render and initial hydration consistent. Read storage, URLs, and other browser state after hydration.
- Change model types through `packages/core/configdoc-1.0.schema.json` and the generation scripts. `pnpm build` regenerates `packages/core/src/generated.ts`. Validate the model version and graph references at the input boundary. Explicitly unresolved Java types remain valid leaves.
- Preserve contextual schema paths and property anchors. Shared schemas can appear under several paths, and internal export IDs belong to a single document.

## UI and navigation

- Use [frontend-foundations](.agents/skills/frontend-foundations/SKILL.md) for UI work and [astryx-design-system](.agents/skills/astryx-design-system/SKILL.md) for components and theming. Check component APIs with `pnpm exec astryx component <Component>`. Neutral is the default theme. Preserve system, light, and dark appearance.
- Use Astryx TreeList for the property hierarchy, Breadcrumbs for contextual ancestry, and Astryx dialog layout components for search. Wrap Lucide glyphs in Astryx Icon and give icon-only controls accessible names. Use Toast for recoverable errors and warnings.
- Keep the header and sidebar in stable grid regions while the article and sidebar scroll independently. Preserve scrollbar space when overflow changes. Route pending feedback through the existing BProgress React provider and clear it after success, failure, or superseding navigation.

## Verification

- Run `pnpm test` for code changes. It generates the model types, compiles all three packages, and runs the workerd and Node tests.
- For site changes, build and preview the [Warehouse example](example/configdoc.config.ts) using the commands in the [README](README.md#try-the-example). Exercise the affected UI at desktop and mobile widths. For navigation or layout changes, check deep links, scroll position, and keyboard operation. Use `pnpm exec astryx doctor --built example/dist` for Astryx integration checks.
- For changes to entry points, assets, or package dependencies, run `pnpm -r pack` and verify the affected tarballs in a separate pnpm project. Check the affected public imports and build a site with the installed CLI.
