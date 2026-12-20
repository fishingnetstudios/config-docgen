#!/usr/bin/env node
import { parseArgs } from "node:util";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join, resolve, extname, sep } from "node:path";
import { tmpdir } from "node:os";
import { watch } from "chokidar";
import {
  settings,
  publish,
  generate,
  type Settings,
  type Options,
} from "./generator/build.js";
import type { Manifest } from "./site/data.js";

const usage =
  "configdocgen <build|dev|preview> [--config file] [--input file|-] [--base /path/] [--outDir dir] [--port number]";
const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};
const live = `<script type="module">
const stream=new EventSource('/__configdoc')
stream.onmessage=event=>{
 const {error,changes,base}=JSON.parse(event.data)
 if(error){
 if(document.getElementById('app')){
   document.documentElement.dataset.previewError=error
   window.dispatchEvent(new Event('configdoc:preview'))
 }else{
   document.getElementById('diagnostics').textContent=error
 }
 }else if(changes){
 const target=changes[location.pathname]
 if(target===null)sessionStorage.setItem('configdoc-message','This schema was removed or its identity changed.')
 location.replace(target?target+location.search+location.hash:base)
 }
}
const note=sessionStorage.getItem('configdoc-message')
if(note){
 sessionStorage.removeItem('configdoc-message')
 document.documentElement.dataset.previewNote=note
}
</script>`;

async function serve(
  flags: Options,
  opts: Settings,
  dev: boolean,
  port: number,
) {
  const listeners = new Set<import("node:http").ServerResponse>();
  let directory = opts.out,
    site: Manifest | undefined,
    error = "";
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (dev && url.pathname === "/__configdoc") {
        res.writeHead(200, {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-store",
        });
        res.write("data: " + JSON.stringify({ error }) + "\n\n");
        listeners.add(res);
        res.on("close", () => listeners.delete(res));
        return;
      }
      if (url.pathname === "/" && opts.base !== "/") {
        res.writeHead(302, { location: opts.base });
        res.end();
        return;
      }
      if (!url.pathname.startsWith(opts.base)) throw Error();
      const path = resolve(
        directory,
        decodeURIComponent(url.pathname.slice(opts.base.length)) +
          (url.pathname.endsWith("/") ? "index.html" : ""),
      );
      if (!path.startsWith(directory + sep)) throw Error();
      if (dev && !site && path.endsWith(".html")) {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(
          "<!doctype html><title>ConfigDoc diagnostics</title><body><h1>Waiting for a valid export</h1><pre role=alert id=diagnostics></pre>" +
            live,
        );
        return;
      }
      const data = await readFile(path);
      res.writeHead(200, {
        "Content-Type": mime[extname(path)] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end("Page unavailable");
    }
  });
  const watchFiles = watch([], {
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 50 },
  });
  async function rebuild() {
    const next = await mkdtemp(join(tmpdir(), "docgen-"));
    let changes: Record<string, string | null> | undefined;
    try {
      const current = await settings(flags);
      watchFiles.add([
        current.file,
        current.input,
        current.assets,
        ...Object.values(current.config.slots ?? {}).map((f) =>
          resolve(current.root, f),
        ),
        ...(current.config.styles ?? []).map((f) => resolve(current.root, f)),
        ...(current.config.theme?.custom
          ? [resolve(current.root, current.config.theme.custom)]
          : []),
      ]);
      const updated = await generate(current, next, live);
      changes = Object.create(null) as Record<string, string | null>;
      if (site)
        for (const r of Object.values(site.routes)) {
          const match = Object.values(updated.routes).filter(
            (n) => n.identity === r.identity,
          );
          changes[r.url] = match.length === 1 ? match[0].url : null;
        }
      const previous = site ? directory : undefined;
      directory = next;
      opts = current;
      site = updated;
      error = "";
      if (previous)
        void rm(previous, { recursive: true, force: true }).catch(
          console.error,
        );
    } catch (e) {
      error = String(e);
      console.error(error);
      await rm(next, { recursive: true, force: true });
    }
    for (const res of listeners)
      res.write(
        "data: " + JSON.stringify({ changes, error, base: opts.base }) + "\n\n",
      );
  }
  if (dev) {
    let pending = Promise.resolve();
    watchFiles.on("all", () => {
      pending = pending.then(rebuild);
    });
    pending = pending.then(rebuild);
    await pending;
  }
  server.listen(port, "127.0.0.1", () =>
    console.log("http://127.0.0.1:" + port + opts.base),
  );
  async function close() {
    await watchFiles.close();
    for (const res of listeners) res.end();
    server.close();
    if (site) await rm(directory, { recursive: true, force: true });
  }
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
}
async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      config: { type: "string" },
      input: { type: "string" },
      base: { type: "string" },
      outDir: { type: "string" },
      port: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  const [cmd] = positionals;
  if (positionals.length !== 1 || !["build", "dev", "preview"].includes(cmd))
    throw Error(usage);
  const opts = await settings(values);
  if (cmd === "build") {
    const site = await publish(opts);
    console.log(
      "Built " +
        Object.keys(site.routes).length +
        " schema pages in " +
        opts.out,
    );
  } else {
    if (cmd === "dev" && opts.input === "-") throw Error("dev requires a file");
    const port = Number(values.port ?? (cmd === "dev" ? 5173 : 4173));
    if (!Number.isInteger(port) || port < 1 || port > 65535)
      throw Error("Invalid port");
    await serve(values, opts, cmd === "dev", port);
  }
}
main().catch((error) => {
  console.error(String(error));
  process.exitCode = 1;
});
