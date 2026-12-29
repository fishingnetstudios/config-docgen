import type { ReactNode } from "react";
import type {
  JavaType,
  Schema,
  Validation,
} from "@fishingnetstudios/config-docgen-core";
/**
 * A traversal from one schema to another through a property binding or a discriminator
 * shape.
 */
export type Edge = { label: string; target: string };
/** Navigation and payload metadata for a generated schema page. */
export type Route = {
  /** Display title of the schema page. */
  title: string;
  /** Schema page URL including the deployment base path. */
  url: string;
  /** Identity used to match the schema across preview rebuilds. */
  identity: string;
  /** URL of the schema page's JSON payload. */
  payload: string;
  /** Canonical navigation path from a root to this schema. */
  via: string;
  /** Property names and their corresponding page fragment identifiers. */
  properties: { name: string; anchor: string; typeLabel?: string }[];
  /** Outgoing navigation edges for this schema. */
  edges: Edge[];
};
/** Site-wide metadata supplied to React slots. */
export type Manifest = {
  /** Display title of the site. */
  title: string;
  /** Deployment base path. */
  base: string;
  /** Root schema IDs in export order. */
  roots: string[];
  /** Generated routes keyed by schema ID within this build. */
  routes: Record<string, Route>;
  /** URL of the site's search index. */
  search: string;
  /** Configured initial color appearance. */
  appearance: "system" | "light" | "dark";
};
/** Data required to render a schema reference page. */
export type Page = {
  /** Schema ID used to look up the page in the site routes. */
  id: string;
  /** Schema displayed on this page. */
  schema: Schema;
  /** Java type descriptors used by the page, keyed by type ID. */
  types: Record<string, JavaType>;
  /** Validations used by the page, keyed by validation ID. */
  validations: Record<string, Validation>;
  /** Javadoc URLs keyed by Java type ID. */
  links: Record<string, string>;
};
export type SearchRow = { id: string; index: number; text: string };

export type SiteData = { site: Manifest; initial?: Page };
export type SiteRenderer = (data: SiteData) => ReactNode;
