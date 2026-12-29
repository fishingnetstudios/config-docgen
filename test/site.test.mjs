import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { resolve, join } from "node:path";
import { slots } from "@fishingnetstudios/config-docgen-static";
import { settings, publish } from "../packages/static/lib/generator/build.js";

test("renders all eleven slots, honors the deployment base and keeps a good build on invalid input", async (t) => {
  const directory = await mkdtemp(resolve(".docgen-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const input = join(directory, "configdoc.json");
  await writeFile(input, await readFile("example/configdoc.json"));
  const config = join(directory, "configdoc.config.ts");
  for (const slot of slots)
    await writeFile(
      join(directory, slot + ".tsx"),
      "export default function Slot(){return <strong>" + slot + "</strong>}",
    );
  await writeFile(
    config,
    "export default " +
      JSON.stringify({
        slots: Object.fromEntries(slots.map((slot) => [slot, slot + ".tsx"])),
        base: "/old/",
        javadoc: {
          sources: ["java.util", "io.github", "example.voice"].map((pkg) => ({
            package: pkg,
            base: "https://docs.example.org/",
          })),
        },
        title: "Warehouse [reference]",
        theme: { custom: "../example/custom.ts" },
      }),
  );
  const opts = await settings({ config, base: "/docs/" });
  assert.equal(opts.input, input);
  await publish(opts);
  const file = join(directory, "dist/schemas/warehouse/index.html");
  const page = await readFile(file, "utf8");
  const home = await readFile(join(directory, "dist/index.html"), "utf8");
  for (const slot of slots)
    assert.ok(
      (slot.startsWith("Home") ? home : page).includes(
        "<strong>" + slot + "</strong>",
      ),
      slot,
    );
  const llmsPath = join(directory, "dist/llms.txt");
  const llms = await readFile(llmsPath, "utf8");
  assert.ok(llms.startsWith("# Warehouse \\[reference\\]\n"));
  assert.match(llms, /\[Storage\]\(\.\/schemas\/storage\/\)/);
  for (const html of [page, home]) {
    assert.match(html, /rel="describedby" href="\/docs\/llms\.txt"/);
  }
  assert.match(page, /data-astryx-theme="warehouse"/);
  assert.match(
    page,
    /href="\/docs\/schemas\/storage\/\?via=game\.warehouse%5B%5D\.storages"/,
  );
  assert.match(page, /astryx-tree-list/);
  assert.match(page, /Warehouse&lt;Item&gt;/);
  assert.doesNotMatch(page, />warehouse\[(?:0)?\]</);
  assert.match(page, /href="[^"]+\?via=game\.warehouse%5B0%5D"/);
  assert.match(page, /astryx-breadcrumbs/);
  assert.match(page, /lucide-monitor/);
  assert.match(page, /must be at least 3/);
  async function article(schema, property) {
    const html = await readFile(
      join(directory, "dist/schemas", schema, "index.html"),
      "utf8",
    );
    return html.split('<article id="' + property + '">')[1].split("</article>")[0];
  }
  const storageType = await article("storage", "type");
  assert.match(storageType, /astryx-metadata-list/);
  assert.equal(storageType.match(/<dt\b/g)?.length, 4);
  assert.match(storageType, />FOOD<\/dt><dd\b[^>]*>food<\/dd>/);
  const kind = await article("item", "kind");
  assert.match(kind, /astryx-metadata-list/);
  assert.match(kind, /potion\.healing[\s\S]*href="\/docs\/schemas\/potion\//);
  assert.match(kind, /weapon[\s\S]*href="\/docs\/schemas\/weapon\//);
  const broadcasts = await article("game", "broadcasts");
  assert.doesNotMatch(broadcasts, /astryx-token/);
  assert.equal(broadcasts.match(/data-javadoc="true"/g)?.length, 3);
  assert.doesNotMatch(page, /<iframe/);
  for (const name of ["Map", "List"]) {
    assert.ok(broadcasts.includes('href="https://docs.example.org/java/util/' + name + '.html"'));
  }
  assert.equal(broadcasts.match(/target="_blank"/g)?.length, 3);
  assert.match(broadcasts, /href="\/docs\/schemas\/location\/\?via=game.broadcasts"/);
  assert.equal(broadcasts.match(/lucide-external-link/g)?.length, 1);
  assert.match(broadcasts, /Location\.html"/);
  assert.doesNotMatch(broadcasts, /VoiceChannel\.html/);
  assert.match(broadcasts, /data-unresolved="true"[^>]*>[\s\S]*VoiceChannel/);
  assert.doesNotMatch(broadcasts, /\(unresolved\)/);
  await writeFile(input, "{}");
  await assert.rejects(publish(opts));
  assert.equal(await readFile(file, "utf8"), page);
  await writeFile(input, await readFile("example/configdoc.json"));
  await mkdir(join(directory, "public"));
  await writeFile(join(directory, "public/llms.txt"), "# Custom AI index\n");
  await publish(opts);
  assert.equal(await readFile(llmsPath, "utf8"), "# Custom AI index\n");
});
