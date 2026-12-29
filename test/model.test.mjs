import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseDocument } from "@fishingnetstudios/config-docgen-core";
import { buildGraph } from "../packages/static/lib/generator/graph.js";
import { paths, contextPath, trail } from "../packages/static/lib/site/navigation.js";
// Exercise the original Warehouse subgraph without assuming export-local IDs.
const game = JSON.parse(readFileSync("example/configdoc.json", "utf8"));
const warehouse = game.schemas[game.roots[0]].properties
  .find((p) => p.name === "warehouse")
  .bindings.find((b) => !b.path.length).schema;
const fixture = { ...game, roots: [warehouse] };
const fields = fixture.schemas[warehouse].properties;
const storage = fields[1].bindings[0].schema;
function checked(data) {
  const result = parseDocument(data);
  assert.deepEqual(result.diagnostics, []);
  return result.document;
}
test("reads Java output and accepts optional additions", () => {
  const doc = checked({ ...fixture, formatVersion: "1.4", future: true });
  const root = doc.getRoots()[0];
  assert.equal(
    doc.resolveBinding(root.properties[1], ["component"]),
    doc.getSchema(storage),
  );
  assert.equal(doc.findSchema("constructor"), undefined);
  assert.throws(() => doc.getSchema("missing"));
  assert.throws(() => doc.raw.roots.push("x"));
  assert.deepEqual(
    JSON.parse(JSON.stringify(doc.raw)).schemas,
    fixture.schemas,
  );
  assert.equal(parseDocument({ ...fixture, formatVersion: "2.0" }).ok, false);
  assert.equal(parseDocument("{").ok, false);
});
test("unresolved is valid, broken IDs and paths fail", () => {
  const data = structuredClone(fixture);
  data.types[fields[0].type].unresolved = true;
  checked(data);
  data.schemas[warehouse].properties[0].type = "unknown";
  data.schemas[warehouse].properties[1].bindings[0].path = [42];
  const result = parseDocument(data);
  assert.equal(result.ok, false);
  assert.deepEqual(
    result.diagnostics.map((d) => d.path),
    [
      "/schemas/" + warehouse + "/properties/0/type",
      "/schemas/" + warehouse + "/properties/1/bindings/0/path",
    ],
  );
});
test("shared paths, cycles, stable routes and explicit slugs", () => {
  const data = structuredClone(fixture);
  const fields = data.schemas[warehouse].properties;
  fields.push({ ...fields[1], name: "backup" });
  data.schemas[storage].properties.push({
    ...fields[0],
    name: "parent",
    type: data.schemas[warehouse].type,
    bindings: [{ path: [], schema: warehouse }],
  });
  const doc = checked(data);
  const { manifest } = buildGraph(
    doc,
    { roots: [{ index: 0, slug: "storage" }] },
    "/app/",
  );
  assert.match(manifest.routes[storage].url, /^\/app\/schemas\/storage-/);
  assert.deepEqual(paths(manifest, storage), [
    "storage.storages",
    "storage.backup",
  ]);
  const steps = trail(manifest, "storage.storages.parent");
  assert.deepEqual(
    steps.map((s) => s.id),
    [warehouse, storage, warehouse],
  );
  assert.equal(
    steps[1].href,
    manifest.routes[storage].url + "?via=storage.storages",
  );
  assert.deepEqual(trail(manifest, "storage.unknown"), []);
  assert.equal(contextPath(manifest, storage, "stale"), "storage.backup");
  assert.equal(
    contextPath(manifest, storage, "storage.storages"),
    "storage.storages",
  );
  assert.throws(
    () =>
      buildGraph(
        doc,
        {
          schemas: {
            [data.types[data.schemas[warehouse].type].name]: { slug: "x" },
            [data.types[data.schemas[storage].type].name]: { slug: "x" },
          },
        },
        "/",
      ),
    /Duplicate slug/,
  );
});
test("anonymous root identities survive order changes and fail on identical inputs", () => {
  const data = structuredClone(fixture);
  data.schemas[warehouse] = {
    kind: "dictionary",
    properties: data.schemas[warehouse].properties,
  };
  const route = () =>
    buildGraph(checked(data), {}, "/").manifest.routes[warehouse].url;
  const url = route();
  data.schemas[warehouse].properties.reverse();
  assert.equal(route(), url);
  data.schemas.copy = data.schemas[warehouse];
  data.roots.push("copy");
  assert.throws(route, /Indistinguishable roots/);
  assert.equal(
    buildGraph(
      checked(data),
      {
        roots: [
          { index: 0, slug: "a" },
          { index: 1, slug: "b" },
        ],
      },
      "/",
    ).manifest.roots.length,
    2,
  );
});
