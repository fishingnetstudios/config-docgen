import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseDocument } from "@fishingnetstudios/config-docgen-core";
import { createConfigDocWorker } from "@fishingnetstudios/config-docgen-mcp";
import { createLookup } from "../lib/lookup.js";

const raw = JSON.parse(
  readFileSync(
    new URL("../../../example/configdoc.json", import.meta.url),
    "utf8",
  ),
);
function lookup(model) {
  const result = parseDocument(model);
  assert.deepEqual(result.diagnostics, []);
  return createLookup(result.document, "revision");
}
const api = lookup(raw);
const [root] = raw.roots;

test("rejects invalid exports before serving requests", () => {
  assert.throws(
    () =>
      createConfigDocWorker({
        name: "Game",
        version: "1",
        document: { ...raw, roots: ["missing"] },
      }),
    /roots\/0.*missing/,
  );
});
test("search, paging and aliases preserve the exact schema and property identities", () => {
  const all = api.search("RULES", {});
  const rules = all.items.filter(
    (hit) => !hit.property && hit.name.endsWith("$Rules"),
  );
  assert.equal(rules.length, 2);
  assert.notDeepEqual(rules[0].path, rules[1].path);
  const first = api.search("rules", { limit: 1 });
  assert.deepEqual(
    api.search("rules", { offset: first.nextOffset }).items,
    all.items.slice(1),
  );
  assert.equal(api.search("no such configuration option", {}).total, 0);
  assert.equal(api.search("motd", {}).items[0].property, "server-name");
  const info = api.explain(root, "motd", {});
  assert.equal(info.property.name, "server-name");
  assert.equal(info.validations.length, 2);
  const world = api.resolve(root, "world", []).target;
  assert.equal(
    api.explain(world.schemaId, "ruins.v2/入口", {}).property.name,
    "ruins.v2/入口",
  );
  assert.throws(() => api.getSchema("constructor", {}), /Unknown schema/);
  const model = structuredClone(raw);
  model.schemas[root].properties[1].aliases.push("motd");
  assert.throws(() => lookup(model).explain(root, "motd", {}), /Ambiguous/);
});
test("nested bindings, shared schemas, cycles and unresolved Java types", () => {
  const quest = api.resolve(root, "missions", [1, 0, "component"]).target;
  assert.match(quest.name, /Quest$/);
  assert.deepEqual(api.resolve(quest.schemaId, "next", []).target, quest);
  assert.ok(
    api
      .usages(quest.schemaId, {})
      .items.some((e) => e.source === quest.schemaId),
  );
  const item = api.resolve(root, "starter-kit", [0]).target;
  assert.equal(
    api.resolve(root, "warehouse", [0]).target.schemaId,
    item.schemaId,
  );
  assert.ok(
    api
      .explain(root, "broadcasts", {})
      .types.items.some((r) => r.type.unresolved),
  );
  assert.throws(
    () => api.resolve(root, "broadcasts", [0]),
    /No schema binding/,
  );
});
