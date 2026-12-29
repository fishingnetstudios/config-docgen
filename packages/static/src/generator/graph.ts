import { createHash } from "node:crypto";
import type { SiteConfig } from "../index.js";
import type {
  ConfigDocDocument,
  JavaType,
  Property,
  Schema,
  TypeId,
} from "@fishingnetstudios/config-docgen-core";
import type { Edge, Route, Manifest, Page, SearchRow } from "../site/data.js";
export const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex").slice(0, 12);
const slugify = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "schema";
function safeSlug(slug: string) {
  if (!/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+$/.test(slug))
    throw Error("Invalid schema slug " + slug);
  return slug;
}
function javadoc(config: SiteConfig, name: string) {
  const custom = config.javadoc?.resolve?.({ name });
  const source = config.javadoc?.sources
    ?.filter((s) => name.startsWith(s.package + "."))
    .sort((a, b) => b.package.length - a.package.length)[0];
  const link =
    custom === undefined && source
      ? source.base.replace(/\/?$/, "/") +
        (source.module ? source.module + "/" : "") +
        name.replaceAll(".", "/").replaceAll("$", ".") +
        ".html"
      : custom;
  if (!link) return;
  const url = new URL(link);
  if (!["https:", "http:"].includes(url.protocol))
    throw Error("Invalid Javadoc protocol for " + name);
  return url.href;
}
function edges(s: Schema) {
  const items: Edge[] = [];
  for (const p of s.properties) {
    for (const binding of p.bindings ?? []) {
      const suffix =
        (p.bindings?.length ?? 0) > 1 ? "[" + binding.path.join(",") + "]" : "";
      items.push({
        label: encodeURIComponent(p.name).replaceAll(".", "%2E") + suffix,
        target: binding.schema,
      });
    }
  }
  if (s.kind === "class")
    for (const shape of s.shapes ?? [])
      items.push({
        label: encodeURIComponent(
          shape.property + "=" + shape.value,
        ).replaceAll(".", "%2E"),
        target: shape.schema,
      });
  return items;
}
function typeLabel(types: Page["types"], id: TypeId, parents: TypeId[] = []): string {
  if (parents.includes(id)) return "…";
  const type = types[id];
  const child = (ref: TypeId) => typeLabel(types, ref, [...parents, id]);
  switch (type.kind) {
    case "array":
      return child(type.component) + "[]";
    case "parameterized":
      return child(type.raw) + "<" + type.arguments.map(child).join(", ") + ">";
    case "wildcard":
      if (type.lowerBounds.length)
        return "? super " + type.lowerBounds.map(child).join(" & ");
      return type.upperBounds.length
        ? "? extends " + type.upperBounds.map(child).join(" & ")
        : "?";
    default:
      return type.name.split(/[.$]/).pop()!;
  }
}

function typeRefs(t: JavaType): readonly TypeId[] {
  switch (t.kind) {
    case "array":
      return [t.component];
    case "parameterized":
      return [t.raw, ...t.arguments, ...(t.owner ? [t.owner] : [])];
    case "wildcard":
      return [...t.upperBounds, ...t.lowerBounds];
    case "variable":
      return t.bounds;
    default:
      return [];
  }
}
export function buildGraph(
  doc: ConfigDocDocument,
  config: SiteConfig,
  base: string,
) {
  const { schemas, roots } = doc.raw;
  if (!roots.length) throw Error("No root schemas");
  function signature(id: TypeId, seen = new Set<string>()): unknown {
    const t = doc.getType(id);
    if (seen.has(id)) return "recursive";
    const nested = (ref: TypeId) => signature(ref, new Set(seen).add(id));
    if (t.kind === "wildcard")
      return [t.kind, t.upperBounds.map(nested), t.lowerBounds.map(nested)];
    if (t.kind === "parameterized")
      return [
        t.kind,
        nested(t.raw),
        t.arguments.map(nested),
        t.owner && nested(t.owner),
      ];
    return [t.kind, "name" in t ? t.name : "", typeRefs(t).map(nested)];
  }
  const info = Object.entries(schemas).map(([id, s]) => {
    const type = s.kind === "class" ? doc.getType(s.type) : undefined;
    const binary = type && "name" in type ? type.name : "";
    const index = roots.findIndex((root) => root === id);
    const override =
      index < 0
        ? undefined
        : config.roots?.find((o) => o.index === index || o.type === binary);
    const name = binary.split(/[.$]/).pop() || "Dictionary";
    const fingerprint =
      !binary && index >= 0
        ? hash(
            JSON.stringify(
              s.properties
                .map((p) => [p.name, signature(p.type)])
                .sort((a, b) =>
                  JSON.stringify(a).localeCompare(JSON.stringify(b), "en"),
                ),
            ),
          )
        : "";
    const key = override?.slug || binary || fingerprint;
    return {
      id,
      s,
      binary,
      index,
      name,
      override,
      key,
      edges: edges(s),
      fingerprint,
    };
  });
  const byId = new Map(info.map((i) => [i.id, i]));
  const counts = new Map<string, number>();
  for (const i of info) counts.set(i.binary, (counts.get(i.binary) ?? 0) + 1);
  const path = new Map<string, string>();
  const sortedRoots = info
    .filter((i) => i.index >= 0)
    .sort((a, b) => a.key.localeCompare(b.key, "en"));
  const rootKeys = new Map<string, number>();
  const segment = (s: string) => encodeURIComponent(s).replaceAll(".", "%2E");
  const shortKeys = sortedRoots.map(
    (i) =>
      i.override?.slug ??
      (i.binary ? slugify(i.name) : "dictionary-" + i.fingerprint),
  );
  for (const i of sortedRoots) {
    const previous = rootKeys.get(i.key);
    if (previous !== undefined)
      throw Error(
        "Indistinguishable roots " +
          previous +
          " and " +
          i.index +
          "; set distinct roots[].slug overrides by index",
      );
    rootKeys.set(i.key, i.index);
    const short = shortKeys[sortedRoots.indexOf(i)];
    path.set(
      i.id,
      segment(
        shortKeys.indexOf(short) === shortKeys.lastIndexOf(short)
          ? short
          : i.key,
      ),
    );
  }
  const queue = [...sortedRoots];
  for (const item of queue) {
    for (const e of [...item.edges].sort((a, b) =>
      a.label.localeCompare(b.label, "en"),
    )) {
      if (path.has(e.target)) continue;
      path.set(e.target, path.get(item.id) + "." + e.label);
      queue.push(byId.get(e.target)!);
    }
  }
  const reserved = new Map<string, string>();
  const entries = queue.map((i) => {
    const via = path.get(i.id)!;
    const identity =
      i.binary && counts.get(i.binary) === 1
        ? i.binary
        : JSON.stringify([i.binary, via]);
    const settings = {
      ...config.schemas?.[i.binary],
      ...config.schemas?.[via],
      ...i.override,
    };
    const title =
      settings.title ||
      (!i.binary && i.index < 0
        ? decodeURIComponent(via.split(".").pop()!)
        : i.name);
    const slug =
      settings.slug !== undefined
        ? safeSlug(settings.slug)
        : slugify(i.binary ? i.name : title) +
          (i.fingerprint ? "-" + i.fingerprint : "");
    if (settings.slug) {
      const previous = reserved.get(slug);
      if (previous)
        throw Error(
          "Duplicate slug " + slug + " for " + previous + " and " + via,
        );
      reserved.set(slug, via);
    }
    return { ...i, identity, via, title, slug, explicit: !!settings.slug };
  });
  const routes: Record<string, Route> = Object.create(null);
  const pages: Page[] = [],
    search: SearchRow[] = [];
  const slugCounts = new Map<string, number>();
  for (const entry of entries)
    slugCounts.set(entry.slug, (slugCounts.get(entry.slug) ?? 0) + 1);
  for (const item of entries) {
    const { s, id, title, via, identity } = item;
    let slug = item.slug;
    if (!item.explicit && slugCounts.get(slug)! > 1)
      slug += "-" + hash(identity);
    if (!item.explicit && reserved.has(slug))
      throw Error("Ambiguous route " + slug + "; provide explicit slugs");
    reserved.set(slug, via);
    const page: Page = {
      id,
      schema: s,
      types: Object.create(null),
      links: Object.create(null),
      validations: Object.create(null),
    };
    function include(ref: TypeId) {
      if (page.types[ref]) return;
      const t = doc.getType(ref);
      page.types[ref] = t;
      if (t.kind === "class" || t.kind === "enum") {
        const link = javadoc(config, t.name);
        if (link) page.links[ref] = link;
      }
      typeRefs(t).forEach(include);
      if (t.kind === "variable") {
        const d = t.declaration;
        include(d.type);
        if (d.kind !== "class") d.parameters.forEach(include);
        if (d.kind === "method") include(d.returnType);
      }
    }
    if (s.kind === "class") include(s.type);
    const properties = s.properties.map((p: Property, index) => {
      include(p.type);
      const names = new Set<string>();
      function collect(ref: TypeId) {
        if (names.has(ref)) return;
        names.add(ref);
        typeRefs(doc.getType(ref)).forEach(collect);
      }
      collect(p.type);
      const validations = doc.getValidations(p);
      p.validations.forEach((v) => {
        page.validations[v] = doc.getValidation(v);
        include(page.validations[v].type);
      });
      search.push({
        id,
        index,
        text: [
          ...p.aliases,
          ...p.description,
          ...Array.from(names, (ref) => {
            const t = page.types[ref];
            return "name" in t ? t.name : "";
          }),
          ...validations.map((v) => v.message),
        ]
          .join(" ")
          .toLowerCase(),
      });
      return {
        name: p.name,
        anchor: encodeURIComponent(p.name),
        typeLabel: (p.bindings?.length ?? 0) > 1
          ? typeLabel(page.types, p.type)
          : undefined,
      };
    });
    pages.push(page);
    routes[id] = {
      title,
      identity,
      via,
      properties,
      edges: item.edges,
      url: base + "schemas/" + slug + "/",
      payload: base + "data/" + hash(JSON.stringify(page)) + ".json",
    };
  }
  const manifest: Manifest = {
    title: config.title ?? "Configuration",
    base,
    roots: [...roots],
    routes,
    appearance: config.theme?.appearance ?? "system",
    search: base + "data/search-" + hash(JSON.stringify(search)) + ".json",
  };
  return { manifest, pages, search };
}
