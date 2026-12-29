// Compare the actual Java exports and exercise invalid inputs in memory only.
import { readFileSync } from "node:fs";
import { parseDocument } from "@fishingnetstudios/config-docgen-core";
import { buildGraph } from "../packages/static/lib/generator/graph.js";
import { trail } from "../packages/static/lib/site/navigation.js";

const read = (name) =>
  JSON.parse(readFileSync("example/.build/" + name + ".json", "utf8"));
const original = read("edges");
const reordered = read("reordered");
const [match, legacy, current, prizes] = original.roots;

function graph(model, left = "legacy", right = "current") {
  const parsed = parseDocument(model);
  if (!parsed.ok) throw Error(JSON.stringify(parsed.diagnostics));
  const roots = [
    { index: 1, slug: left },
    { index: 2, slug: right },
    { index: 3, title: "Tournament prizes" },
  ];
  return buildGraph(parsed.document, { roots }, "/edge-cases/").manifest;
}

const site = graph(original);
function inspect(name, probe) {
  try {
    console.log(name, probe());
  } catch (error) {
    console.log(name, error.message);
  }
}
inspect("Dictionary URLs before and after reordering", () => [
  site.routes[prizes].url,
  graph(reordered).routes[reordered.roots[3]].url,
]);
inspect("Canonical paths resolving to another schema", () =>
  Object.entries(site.routes)
    .filter(([id, route]) => trail(site, route.via).at(-1)?.id !== id)
    .map(([, route]) => route.via),
);
inspect("Match identity before and after adding an unreachable copy", () => {
  const copy = structuredClone(original);
  copy.schemas.unused = structuredClone(copy.schemas[match]);
  return [site.routes[match].identity, graph(copy).routes[match].identity];
});
inspect("Case-only slug differences (never written to disk)", () => {
  const { routes } = graph(original, "Rules", "rules");
  return [routes[legacy].url, routes[current].url];
});
inspect("Repeated binding position on migration", () => {
  const copy = structuredClone(original);
  const field = copy.schemas[match].properties.find(
    (p) => p.name === "migration",
  );
  field.bindings[1].path = [...field.bindings[0].path];
  const { routes } = graph(copy);
  return routes[match].edges.filter((e) => e.label.startsWith("migration"));
});
