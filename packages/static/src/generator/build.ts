import {
  build,
  loadConfigFromFile,
  normalizePath,
  type InlineConfig,
} from "vite";
import { resolve, dirname, relative, join, sep, isAbsolute } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
import {
  readFile,
  writeFile,
  mkdir,
  mkdtemp,
  rm,
  rename,
  cp,
  readdir,
} from "node:fs/promises";
import { generateThemeCSS, isDefinedTheme } from "@astryxdesign/core/theme";
import { slots, type SiteConfig } from "../index.js";
import { parseDocument } from "@fishingnetstudios/config-docgen-core";
import { buildGraph, hash } from "./graph.js";
import { renderLlmsTxt } from "./llms.js";
import type { Page } from "../site/data.js";
export interface Options {
  config?: string;
  base?: string;
  input?: string;
  outDir?: string;
}
async function load(file: string) {
  const res = await loadConfigFromFile(
    { command: "build", mode: "production" },
    file,
    dirname(file),
    "silent",
  );
  if (!res) throw Error("Cannot read " + file);
  return res.config;
}
export async function settings(flags: Options) {
  const file = flags.config
    ? resolve(flags.config)
    : resolve("configdoc.config.ts");
  const config: SiteConfig =
    flags.config || existsSync(file) ? ((await load(file)) as SiteConfig) : {};
  const root = dirname(file);
  const base = flags.base ?? config.base ?? "/";
  if (
    !/^\/(?:[A-Za-z0-9._~-]+\/)*$/.test(base) ||
    base.split("/").some((x) => x === ".." || x === ".")
  )
    throw Error("Expected a base like /docs/");
  const out = flags.outDir
    ? resolve(flags.outDir)
    : resolve(root, config.outDir ?? "dist");
  const input =
    flags.input === "-"
      ? "-"
      : flags.input
        ? resolve(flags.input)
        : resolve(root, config.input ?? "configdoc.json");
  const assets = resolve(root, config.publicDir ?? "public");
  return { config, root, base, out, input, assets, file };
}
export type Settings = Awaited<ReturnType<typeof settings>>;
const quote = JSON.stringify;
const absolute = (path: string) => quote(normalizePath(path));
const modulePath = (spec: string) =>
  absolute(fileURLToPath(import.meta.resolve(spec)));
const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
async function bundle(opts: Settings, temp: string, out: string) {
  const { root, config, base } = opts;
  const imports: string[] = [];
  const css = [modulePath("../site/styles/astryx.css")];
  const preset = config.theme?.preset ?? "neutral";
  if (config.theme?.custom) {
    const custom = resolve(root, config.theme.custom);
    const theme = await load(custom);
    if (!isDefinedTheme(theme))
      throw Error("Expected default export from defineTheme in " + custom);
    const rules = generateThemeCSS(theme);
    const path = join(temp, "theme.css");
    await writeFile(
      path,
      "@layer reset{" +
        rules.prose +
        "}\n@layer astryx-theme{" +
        rules.component +
        "}",
    );
    css.push(absolute(path));
    imports.push("import theme from " + absolute(custom));
  } else if (preset === "neutral") {
    // Load the generated theme styles before site and author overrides.
    const neutral = modulePath("../neutral.js");
    css.push(neutral);
    imports.push("import theme from " + neutral);
  } else {
    if (preset !== "butter") throw Error("Unknown Astryx theme " + preset);
    const pkg = "@astryxdesign/theme-" + preset;
    imports.push(
      "import { " +
        preset +
        "Theme as theme } from " +
        modulePath(pkg + "/built"),
    );
    css.push(modulePath(pkg + "/theme.css"), modulePath(pkg + "/fonts.css"));
  }
  css.push(
    modulePath("../site/styles/site.css"),
    ...(config.styles ?? []).map((x) => absolute(resolve(root, x))),
  );
  const names = Object.entries(config.slots ?? {}).map(([name, file]) => {
    if (!slots.some((slot) => slot === name))
      throw Error("Unknown slot " + name);
    imports.push("import " + name + " from " + absolute(resolve(root, file)));
    return name;
  });
  imports.push(
    "import {Site} from " + modulePath("../site/Site.js"),
    "import {createElement} from " + modulePath("react"),
    "const app = props => createElement(Site,{...props,theme,slots:{" +
      names.join(",") +
      "}})",
  );
  const common = imports.join("\n");
  const serverFile = join(temp, "server.mjs");
  const clientFile = join(temp, "client.mjs");
  await writeFile(
    serverFile,
    common +
      "\nimport {createRenderer} from " +
      modulePath("../site/entry-server.js") +
      "\nexport const render = createRenderer(app)",
  );
  await writeFile(
    clientFile,
    css.map((c) => "import " + c).join("\n") +
      "\n" +
      common +
      "\nimport {mount} from " +
      modulePath("../site/entry-client.js") +
      "\nmount(app,theme)",
  );
  const shared: InlineConfig = {
    root: temp,
    configFile: false,
    publicDir: false,
    base,
    logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    resolve: {
      alias: [
        {
          find: /^react$/,
          replacement: fileURLToPath(import.meta.resolve("react")),
        },
        {
          find: /^react\/jsx-runtime$/,
          replacement: fileURLToPath(import.meta.resolve("react/jsx-runtime")),
        },
      ],
    },
  };
  await build({
    ...shared,
    ssr: { noExternal: true },
    build: {
      ssr: serverFile,
      outDir: join(temp, "ssr"),
      minify: false,
      rolldownOptions: { output: { entryFileNames: "render.mjs" } },
    },
  });
  const { render } = await import(
    pathToFileURL(join(temp, "ssr/render.mjs")).href
  );
  await build({
    ...shared,
    build: {
      outDir: out,
      emptyOutDir: false,
      cssCodeSplit: false,
      rolldownOptions: {
        input: clientFile,
        output: { entryFileNames: "assets/client-[hash].js" },
      },
    },
  });
  const assets = await readdir(join(out, "assets"));
  const js = assets.find((x) => /^client-.*\.js$/.test(x));
  const styles = assets
    .filter((x) => x.endsWith(".css"))
    .map((x) => '<link rel="stylesheet" href="' + base + "assets/" + x + '">')
    .join("");
  if (!js || !styles) throw Error("Missing client assets");
  return { render, styles, js };
}
async function stdin() {
  let text = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) text += chunk;
  return text;
}
export async function generate(opts: Settings, out: string, devScript = "") {
  const { input, config, base, root, assets } = opts;
  const result = parseDocument(
    input === "-" ? await stdin() : await readFile(input, "utf8"),
  );
  if (!result.ok)
    throw Error(
      result.diagnostics.map((d) => d.path + " " + d.message).join("\n"),
    );
  const { manifest, pages, search } = buildGraph(result.document, config, base);
  const fromPublic = relative(assets, out);
  if (
    existsSync(assets) &&
    !isAbsolute(fromPublic) &&
    !fromPublic.startsWith(".." + sep) &&
    fromPublic !== ".."
  )
    throw Error("Output cannot be inside the public directory");
  const temp = await mkdtemp(join(root, ".docgen-"));
  try {
    await mkdir(join(out, "data"), { recursive: true });
    const { render, styles, js } = await bundle(opts, temp, out);
    if (existsSync(assets)) {
      for (const name of await readdir(assets)) {
        await cp(join(assets, name), join(out, name), {
          recursive: true,
          force: false,
          errorOnExist: true,
        });
      }
    }
    const llmsFile = join(out, "llms.txt");
    if (!existsSync(llmsFile))
      await writeFile(llmsFile, renderLlmsTxt(manifest));
    const json = quote(manifest);
    const manifestFile = "data/manifest-" + hash(json) + ".json";
    await writeFile(join(out, manifestFile), json);
    await writeFile(
      join(out, manifest.search.slice(base.length)),
      quote(search),
    );
    async function emit(initial?: Page) {
      const route = initial && manifest.routes[initial.id];
      const dir = join(out, route?.url.slice(base.length) ?? "");
      const props = { site: manifest, initial };
      const title = esc(
        route ? route.title + " · " + manifest.title : manifest.title,
      );
      const state = quote({
        initial,
        manifest: base + manifestFile,
      }).replaceAll("<", "\\u003c");
      const html =
        '<!doctype html><html lang="en" data-theme="' +
        esc(manifest.appearance) +
        '"><head><meta charset="utf-8"><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
        title +
        "</title>" +
        '<link rel="describedby" href="' +
        base +
        'llms.txt">' +
        styles +
        '<link rel="preload" as="fetch" crossorigin href="' +
        base +
        manifestFile +
        '"></head><body><div id="app">' +
        render(props) +
        '</div><script type="application/json" id="data">' +
        state +
        '</script><script type="module" src="' +
        base +
        "assets/" +
        js +
        '"></script>' +
        devScript +
        "</body></html>";
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, "index.html"), html);
      if (route)
        await writeFile(
          join(out, route.payload.slice(base.length)),
          quote(initial),
        );
    }
    await emit();
    for (const page of pages) await emit(page);
    return manifest;
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
export async function publish(opts: Settings) {
  const { out, root, input, assets } = opts;
  for (const item of [root, process.cwd(), input, assets]) {
    const rel = relative(out, item);
    if (!isAbsolute(rel) && !rel.startsWith(".." + sep) && rel !== "..")
      throw Error("Unsafe output directory " + out);
  }
  await mkdir(dirname(out), { recursive: true });
  const staging = await mkdtemp(join(dirname(out), ".docgen-"));
  try {
    const site = await generate(opts, staging);
    const previous = out + ".previous-" + hash(staging);
    const replace = existsSync(out);
    if (
      replace &&
      (await readdir(out)).length &&
      !existsSync(join(out, ".configdoc"))
    )
      throw Error("Output must be empty or generated by configdoc: " + out);
    await writeFile(join(staging, ".configdoc"), "config-docgen");
    if (replace) await rename(out, previous);
    try {
      await rename(staging, out);
    } catch (e) {
      if (replace) await rename(previous, out);
      throw e;
    }
    if (replace) await rm(previous, { recursive: true, force: true });
    return site;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
