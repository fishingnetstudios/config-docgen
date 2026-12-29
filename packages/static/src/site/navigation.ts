import type { Manifest } from "./data.js";
export function paths(site: Manifest, target: string) {
  const result: string[] = [];
  function visit(id: string, via: string, ancestors: Set<string>) {
    if (id === target) {
      result.push(via);
      return;
    }
    if (ancestors.has(id)) return;
    const next = new Set(ancestors).add(id);
    for (const edge of site.routes[id].edges)
      visit(edge.target, via + "." + edge.label, next);
  }
  for (const id of site.roots) visit(id, site.routes[id].via, new Set());
  return result;
}
export function trail(site: Manifest, via: string) {
  const [root, ...parts] = via.split(".");
  let id = site.roots.find((key) => site.routes[key].via === root);
  if (!id) return [];
  let path = root;
  const steps = [
    { id, label: site.routes[id].title, href: href(site, id, path) },
  ];
  for (const part of parts) {
    id = site.routes[id].edges.find((edge) => edge.label === part)?.target;
    if (!id) return [];
    path += "." + part;
    // Literal brackets in property names are URL-encoded. Only binding suffixes use "[".
    const suffix = part.indexOf("[");
    steps.push({
      id,
      label: suffix < 0
        ? decodeURIComponent(part)
        : decodeURIComponent(part.slice(0, suffix)) + " · " + site.routes[id].title,
      href: href(site, id, path),
    });
  }
  return steps;
}
export function contextPath(site: Manifest, id: string, via: string | null) {
  return via && trail(site, via).at(-1)?.id === id ? via : site.routes[id].via;
}
export function href(site: Manifest, id: string, via: string, anchor = "") {
  return (
    site.routes[id].url +
    "?via=" +
    encodeURIComponent(via) +
    (anchor ? "#" + anchor : "")
  );
}
