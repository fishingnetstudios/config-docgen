import { Ajv } from "ajv";
import schema from "../../configdoc-1.0.schema.json" with { type: "json" };
import type { ConfigDocModel as Input } from "./generated.js";
/** Identifier of a schema within one ConfigDoc export. */
export type SchemaId = string & { readonly __schema: unique symbol };
/** Identifier of a Java type within one ConfigDoc export. */
export type TypeId = string & { readonly __type: unique symbol };
/** Identifier of a validation within one ConfigDoc export. */
export type ValidationId = string & { readonly __validation: unique symbol };
type Immutable<T> = T extends string
  ? T
  : T extends object
    ? { readonly [K in keyof T]: Immutable<T[K]> }
    : T;
/** Deeply readonly representation of a ConfigDoc 1.x export. */
export type ConfigDocModel = Immutable<Input>;
/** Effective configuration schema for a Java class or dictionary. */
export type Schema = ConfigDocModel["schemas"][string];
/** Effective property of a class or dictionary schema. */
export type Property = Schema["properties"][number];
/**
 * Java type descriptor, discriminated by `kind`. Nested type references use IDs from
 * the same export.
 */
export type JavaType = ConfigDocModel["types"][string];
/** Validation message and its associated Java type reference. */
export type Validation = ConfigDocModel["validations"][string];
/**
 * Position inside a property's Java type. A number selects a zero-based generic
 * argument, `"component"` descends one array dimension, and an empty path selects the
 * property type itself.
 */
export type BindingPath = readonly (number | "component")[];
/** Issue reported while reading a ConfigDoc export. */
export interface Diagnostic {
  /** Severity assigned to the issue. */
  severity: "error" | "warning";
  /** Machine-readable issue code, such as `BROKEN_REFERENCE`. */
  code: string;
  /** Human-readable description of the issue. */
  message: string;
  /**
   * JSON Pointer identifying the affected location. The empty string identifies the
   * document root.
   */
  path: string;
}
/**
 * Result of parsing a ConfigDoc export. Check `ok` before accessing `document`.
 * Diagnostics are available in either case.
 */
export type ParseResult =
  | {
      ok: true;
      document: ConfigDocDocument;
      diagnostics: readonly Diagnostic[];
    }
  | { ok: false; diagnostics: readonly Diagnostic[] };
const validate = new Ajv({
  allErrors: true,
  ownProperties: true,
}).compile<Input>(schema);
function lookup<T>(entries: Record<string, T>, id: string): T | undefined {
  return Object.hasOwn(entries, id) ? entries[id] : undefined;
}
function requireEntry<T>(entry: T | undefined, id: string): T {
  if (entry === undefined) throw new RangeError("Unknown reference " + id);
  return entry;
}
/**
 * Provides lookups across the schema, type, and validation registries of a ConfigDoc
 * export.
 */
export class ConfigDocDocument {
  /**
   * Wraps a model that the caller has already validated. Use {@link parseDocument} to
   * validate and freeze an export.
   *
   * @param raw - The underlying model exposed for read-only access.
   */
  constructor(
    /** The ConfigDoc model exposed for read-only access. */
    readonly raw: ConfigDocModel,
  ) {}
  /**
   * Returns root schemas in export order.
   *
   * @throws {@link RangeError} if a root ID is missing from the schema registry.
   */
  getRoots(): readonly Schema[] {
    return this.raw.roots.map((id) => this.getSchema(id));
  }
  /** Looks up a schema by ID. Returns `undefined` if the ID is absent. */
  findSchema(id: string) {
    return lookup(this.raw.schemas, id);
  }
  /** Looks up a Java type by ID. Returns `undefined` if the ID is absent. */
  findType(id: string) {
    return lookup(this.raw.types, id);
  }
  /** Looks up a validation by ID. Returns `undefined` if the ID is absent. */
  findValidation(id: string) {
    return lookup(this.raw.validations, id);
  }
  /**
   * Returns the schema for an ID from this document.
   *
   * @throws {@link RangeError} if the ID is absent.
   */
  getSchema(id: SchemaId) {
    return requireEntry(this.findSchema(id), id);
  }
  /**
   * Returns the Java type for an ID from this document.
   *
   * @throws {@link RangeError} if the ID is absent.
   */
  getType(id: TypeId) {
    return requireEntry(this.findType(id), id);
  }
  /**
   * Returns the validation for an ID from this document.
   *
   * @throws {@link RangeError} if the ID is absent.
   */
  getValidation(id: ValidationId) {
    return requireEntry(this.findValidation(id), id);
  }
  /**
   * Returns validations in the order referenced by the property.
   *
   * @param p - A property from this document.
   * @throws {@link RangeError} if a referenced validation ID is absent.
   */
  getValidations(p: Property) {
    return p.validations.map((id) => this.getValidation(id));
  }
  /**
   * Returns the schema for the property's first binding at the exact type position, or
   * `undefined` if no binding matches.
   *
   * @param p - A property from this document.
   * @param path - Position within the property's Java type.
   * @throws {@link RangeError} if the matching binding's schema ID is absent.
   */
  resolveBinding(p: Property, path: BindingPath) {
    const binding = p.bindings?.find((b) => samePath(b.path, path));
    return binding && this.getSchema(binding.schema);
  }
}
/**
 * Tests whether two binding paths have the same length and identical steps in order.
 */
export function samePath(a: BindingPath, b: BindingPath) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const item of Object.values(value)) freeze(item);
  }
  return value;
}
function pointer(key: string) {
  return key.replaceAll("~", "~0").replaceAll("/", "~1");
}
/**
 * Reads a ConfigDoc 1.x export and validates its structure, registry references, and
 * binding paths.
 *
 * @param input - JSON text or a parsed export object. Object inputs are cloned before
 * validation.
 * @returns A document with a deeply frozen model on success, or diagnostics on failure.
 */
export function parseDocument(input: unknown): ParseResult {
  const diagnostics: Diagnostic[] = [];
  function error(path: string, message: string, code = "BROKEN_REFERENCE") {
    diagnostics.push({ path, message, code, severity: "error" });
  }
  let data: unknown;
  try {
    data =
      typeof input === "string" ? JSON.parse(input) : structuredClone(input);
  } catch (e) {
    error("", String(e), "INVALID_JSON");
    return { ok: false, diagnostics };
  }
  if (!validate(data)) {
    for (const issue of validate.errors ?? [])
      error(
        issue.instancePath,
        issue.message ?? "Invalid value",
        "INVALID_STRUCTURE",
      );
    return { ok: false, diagnostics };
  }
  const doc = new ConfigDocDocument(freeze(data));
  function check(
    group: "schemas" | "types" | "validations",
    id: string,
    path: string,
  ) {
    if (!Object.hasOwn(doc.raw[group], id))
      error(path, "Unknown " + group + " ID " + id);
  }
  doc.raw.roots.forEach((id, i) => check("schemas", id, "/roots/" + i));
  for (const [id, v] of Object.entries(doc.raw.validations))
    check("types", v.type, "/validations/" + pointer(id) + "/type");
  for (const [id, t] of Object.entries(doc.raw.types)) {
    const base = "/types/" + pointer(id) + "/";
    const ref = (value: string, name: string) =>
      check("types", value, base + name);
    const refs = (values: readonly string[], name: string) =>
      values.forEach((v, i) => ref(v, name + "/" + i));
    switch (t.kind) {
      case "array":
        ref(t.component, "component");
        break;
      case "parameterized":
        ref(t.raw, "raw");
        refs(t.arguments, "arguments");
        if (t.owner) ref(t.owner, "owner");
        break;
      case "wildcard":
        refs(t.upperBounds, "upperBounds");
        refs(t.lowerBounds, "lowerBounds");
        break;
      case "variable": {
        refs(t.bounds, "bounds");
        const d = t.declaration;
        ref(d.type, "declaration/type");
        if (d.kind !== "class") refs(d.parameters, "declaration/parameters");
        if (d.kind === "method") ref(d.returnType, "declaration/returnType");
        break;
      }
    }
  }
  for (const [id, s] of Object.entries(doc.raw.schemas)) {
    const base = "/schemas/" + pointer(id);
    if (s.kind === "class") {
      check("types", s.type, base + "/type");
      s.shapes?.forEach((shape, i) =>
        check("schemas", shape.schema, base + "/shapes/" + i + "/schema"),
      );
    }
    s.properties.forEach((p, i) => {
      const path = base + "/properties/" + i;
      check("types", p.type, path + "/type");
      p.validations.forEach((v, j) =>
        check("validations", v, path + "/validations/" + j),
      );
      p.bindings?.forEach((binding, j) => {
        const key = path + "/bindings/" + j;
        check("schemas", binding.schema, key + "/schema");
        let t = doc.findType(p.type);
        for (const step of binding.path) {
          const target: string | undefined =
            step === "component" && t?.kind === "array"
              ? t.component
              : typeof step === "number" && t?.kind === "parameterized"
                ? t.arguments[step]
                : undefined;
          if (!target) {
            error(key + "/path", "Invalid binding path", "INVALID_BINDING");
            return;
          }
          t = doc.findType(target);
        }
        if (t?.kind === "class" && t.unresolved)
          error(key, "Cannot bind an unresolved type", "INVALID_BINDING");
      });
    });
  }
  return diagnostics.length
    ? { ok: false, diagnostics }
    : { ok: true, document: doc, diagnostics };
}
