import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseDocument } from "@fishingnetstudios/config-docgen-core";
import { buildGraph } from "../packages/static/lib/generator/graph.js";
import { trail } from "../packages/static/lib/site/navigation.js";

const result = parseDocument(readFileSync("example/configdoc.json", "utf8"));
assert.deepEqual(result.diagnostics, []);
const doc = result.document;
const [game] = doc.getRoots();
const field = (schema, name) => schema.properties.find((p) => p.name === name);
const target = (schema, name, path = []) =>
  doc.resolveBinding(field(schema, name), path);

test("Game keeps nested type positions, recursive schemas and unresolved plugin leaves", () => {
  const world = target(game, "world");
  const quest = target(game, "missions", [1, 0, "component"]);
  assert.equal(target(quest, "next"), quest);
  assert.equal(target(target(world, "portals", [0]), "destination"), world);
  const spawn = target(world, "spawn");
  assert.equal(
    target(world, "treasure-grid", ["component", "component"]),
    spawn,
  );
  assert.equal(target(game, "broadcasts", [1, 0]), spawn);
  const channel = doc.getType(field(game, "broadcasts").type).arguments[0];
  assert.equal(doc.getType(channel).unresolved, true);
  assert.equal(target(game, "broadcasts", [0]), undefined);
  const item = target(game, "starter-kit", [0]);
  assert.equal(target(game, "warehouse", [0]), item);
  assert.deepEqual(item.shapes.map((s) => s.value).sort(), [
    "potion.healing",
    "weapon",
  ]);
  for (const shape of item.shapes)
    assert.ok(field(doc.getSchema(shape.schema), "display-name"));
});

test("Game canonical paths round-trip and colliding Rules names get unique URLs", () => {
  const { manifest } = buildGraph(doc, {}, "/");
  for (const [id, route] of Object.entries(manifest.routes))
    assert.equal(trail(manifest, route.via).at(-1)?.id, id, route.via);
  const rules = Object.values(manifest.routes).filter(
    (r) => r.title === "Rules",
  );
  assert.equal(rules.length, 2);
  assert.notEqual(rules[0].url, rules[1].url);
  for (const r of rules)
    assert.match(r.url, /^\/schemas\/rules-[0-9a-f]{12}\/$/);
  const steps = trail(manifest, "game.world.ruins%2Ev2%2F%E5%85%A5%E5%8F%A3");
  assert.equal(steps.at(-1).label, "ruins.v2/入口");
});
