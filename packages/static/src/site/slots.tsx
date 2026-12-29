import {
  createContext,
  useContext,
  type ComponentType,
  type AnchorHTMLAttributes,
} from "react";
import type { Manifest, Page, Route } from "./data.js";
import type {
  BindingPath,
  Property,
  Schema,
} from "@fishingnetstudios/config-docgen-core";
import type { SlotName } from "../index.js";
/** Site data and helpers available to every slot component. */
export interface LayoutSlotProps {
  /** Manifest of the generated site. */
  site: Manifest;
  /** Current schema route, if the reader is on a schema page. */
  route?: Route;
  /**
   * Loads a schema page payload in the browser. Pass a schema ID from `site.routes`.
   */
  loadSchema: (id: string) => Promise<Page>;
  /**
   * Returns the generated route for the property's first binding at the exact type
   * position, or `undefined` if there is no matching route.
   */
  resolveBinding: (property: Property, path: BindingPath) => Route | undefined;
}
/** Props for `SchemaBefore` and `SchemaAfter`. */
export interface SchemaSlotProps extends LayoutSlotProps {
  /** Payload for the current schema page. */
  page: Page;
  /** Schema displayed on the current page. */
  schema: Schema;
}
/** Props for `PropertyBefore` and `PropertyAfter`. */
export interface PropertySlotProps extends SchemaSlotProps {
  /** Property currently being rendered. */
  property: Property;
}
/**
 * Optional React components keyed by slot name. Each slot receives the props for its
 * insertion point.
 */
export type Slots = Partial<{
  [K in SlotName]: ComponentType<
    K extends `Property${string}`
      ? PropertySlotProps
      : K extends `Schema${string}`
        ? SchemaSlotProps
        : LayoutSlotProps
  >;
}>;
/**
 * React context that supplies layout props within a ConfigDoc site. The default value
 * outside the provider is `null`.
 */
export const SiteContext = createContext<LayoutSlotProps | null>(null);
/**
 * Reads the current ConfigDoc site's layout context.
 *
 * @throws An error if called outside a provider with layout props.
 */
export function useSite() {
  const site = useContext(SiteContext);
  if (!site) throw Error("useSite requires a ConfigDoc site");
  return site;
}
/**
 * Renders an anchor with `to` as its destination and forwards standard anchor
 * attributes.
 */
export function Link({
  to,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  return <a href={to} {...props} />;
}
