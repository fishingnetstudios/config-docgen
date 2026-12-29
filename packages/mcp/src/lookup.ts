import { samePath } from "@fishingnetstudios/config-docgen-core";
import type {
  ConfigDocDocument,
  Property,
  TypeId,
  BindingPath,
} from "@fishingnetstudios/config-docgen-core";

export class LookupError extends Error {}
type Page = { offset?: number; limit?: number };
function page<T>(items: readonly T[], { offset = 0, limit = 20 }: Page) {
  const end = offset + limit;
  return {
    items: items.slice(offset, end),
    total: items.length,
    ...(end < items.length ? { nextOffset: end } : {}),
  };
}

type Edge = {
  source: string;
  target: string;
  property: string;
  binding?: BindingPath;
  variant?: string;
};
type Hit = { schemaId: string; name: string; property?: string; type?: TypeId };

export function createLookup(doc: ConfigDocDocument, revision: string) {
  const { schemas, roots } = doc.raw;
  const uri = (group: string, id: string) =>
    "configdoc://" + group + "/" + revision + "/~" + encodeURIComponent(id);
  const incoming = new Map<string, Edge[]>();
  const paths = new Map<string, string[]>();
  const index: { text: string; hit: Hit }[] = [];
  function schema(id: string) {
    const s = doc.findSchema(id);
    if (!s) throw new LookupError("Unknown schema ID: " + id);
    return s;
  }
  function typeGraph(ids: TypeId[]) {
    const seen = new Set(ids);
    const records = [];
    for (const id of seen) {
      const t = doc.getType(id);
      switch (t.kind) {
        case "array":
          seen.add(t.component);
          break;
        case "parameterized":
          seen.add(t.raw);
          if (t.owner) seen.add(t.owner);
          for (const i of t.arguments) seen.add(i);
          break;
        case "wildcard":
          for (const i of [...t.lowerBounds, ...t.upperBounds]) seen.add(i);
          break;
        case "variable": {
          for (const i of t.bounds) seen.add(i);
          const d = t.declaration;
          seen.add(d.type);
          if (d.kind !== "class") for (const i of d.parameters) seen.add(i);
          if (d.kind === "method") seen.add(d.returnType);
          break;
        }
      }
      records.push({ id, uri: uri("types", id), type: t });
    }
    return records;
  }
  function name(id: string) {
    const s = schema(id);
    if (s.kind === "dictionary") return "Dictionary " + id;
    const t = doc.getType(s.type);
    return "name" in t ? t.name : s.type;
  }
  function ref(schemaId: string) {
    return {
      schemaId,
      name: name(schemaId),
      uri: uri("schemas", schemaId),
      path: paths.get(schemaId),
    };
  }
  function edges(id: string) {
    const s = schema(id);
    const result: Edge[] = [];
    for (const p of s.properties)
      for (const b of p.bindings ?? [])
        result.push({
          source: id,
          target: b.schema,
          property: p.name,
          binding: b.path,
        });
    if (s.kind === "class")
      for (const v of s.shapes ?? [])
        result.push({
          source: id,
          target: v.schema,
          property: v.property,
          variant: v.value,
        });
    return result;
  }
  // Keep one shortest display path per schema. Record every incoming edge, even back edges.
  for (const id of roots) paths.set(id, [name(id)]);
  for (const [id, path] of paths)
    for (const e of edges(id)) {
      if (!paths.has(e.target))
        paths.set(e.target, [
          ...path,
          e.property,
          ...(e.variant === undefined ? [] : [e.variant]),
        ]);
    }
  for (const id of Object.keys(schemas)) {
    for (const e of edges(id)) {
      const list = incoming.get(e.target) ?? [];
      list.push(e);
      incoming.set(e.target, list);
    }
    const hit = { schemaId: id, name: name(id) };
    index.push({ hit, text: hit.name.toLowerCase() });
    for (const p of schema(id).properties) {
      const names = typeGraph([p.type]).map(({ type }) =>
        "name" in type ? type.name : "",
      );
      index.push({
        hit: { ...hit, property: p.name, type: p.type },
        text: [p.name, ...p.aliases, ...p.description, ...names]
          .join(" ")
          .toLowerCase(),
      });
    }
  }
  function property(id: string, key: string): Property {
    const fields = schema(id).properties;
    const exact = fields.find((p) => p.name === key);
    if (exact) return exact;
    const matches = fields.filter((p) => p.aliases.includes(key));
    if (matches.length !== 1)
      throw new LookupError(
        (matches.length ? "Ambiguous alias: " : "Unknown property: ") + key,
      );
    return matches[0];
  }
  function getSchema(id: string | undefined, options: Page) {
    if (id === undefined) return { revision, ...page(roots.map(ref), options) };
    const s = schema(id);
    const result = page<Property>(s.properties, options);
    return {
      ...ref(id),
      kind: s.kind,
      ...(s.kind === "class"
        ? { type: s.type, variantCount: s.shapes?.length ?? 0 }
        : {}),
      ...result,
      items: result.items.map((p) => ({
        name: p.name,
        aliases: p.aliases,
        type: p.type,
        bindings: p.bindings ?? [],
      })),
    };
  }
  function explain(id: string, key: string, options: Page) {
    const p = property(id, key);
    const validations = p.validations.map((v) => ({
      id: v,
      uri: uri("validations", v),
      ...doc.getValidation(v),
    }));
    return {
      schema: ref(id),
      property: p,
      validations,
      types: page(
        typeGraph([p.type, ...validations.map((v) => v.type)]),
        options,
      ),
    };
  }
  function resolve(id: string, key: string, path: BindingPath) {
    const p = property(id, key);
    const b = p.bindings?.find((b) => samePath(b.path, path));
    if (!b)
      throw new LookupError(
        "No schema binding at this type position. See explain_property for available paths.",
      );
    return { property: p.name, binding: path, target: ref(b.schema) };
  }
  function variants(id: string, options: Page) {
    const s = schema(id);
    return page(
      s.kind === "class"
        ? (s.shapes ?? []).map((v) => ({ ...v, target: ref(v.schema) }))
        : [],
      options,
    );
  }
  function usages(id: string, options: Page) {
    schema(id);
    return page(
      (incoming.get(id) ?? []).map((e) => ({
        ...e,
        sourceSchema: ref(e.source),
      })),
      options,
    );
  }
  function search(query: string, options: Page) {
    const q = query.trim().toLowerCase();
    if (!q) throw new LookupError("Enter a search term");
    const result = page(
      index.filter((row) => row.text.includes(q)),
      options,
    );
    return {
      ...result,
      items: result.items.map(({ hit }) => ({ ...ref(hit.schemaId), ...hit })),
    };
  }
  return { getSchema, explain, resolve, variants, usages, search, revision };
}
