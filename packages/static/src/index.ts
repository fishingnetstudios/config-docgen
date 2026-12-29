/** Supported React component insertion points in the generated site. */
export const slots = [
  "HeaderStart",
  "HeaderEnd",
  "SidebarStart",
  "SidebarEnd",
  "Footer",
  "HomeBefore",
  "HomeAfter",
  "SchemaBefore",
  "SchemaAfter",
  "PropertyBefore",
  "PropertyAfter",
] as const;
/** Name of a supported React component insertion point. */
export type SlotName = (typeof slots)[number];
/** Overrides for a schema page's display name and generated URL. */
export interface Override {
  /** Display title for the schema page. */
  title?: string;
  /**
   * Unique path relative to the site's `schemas/` directory. Use slash-separated
   * segments containing letters, digits, underscores, or hyphens.
   */
  slug?: string;
}
/**
 * Options for the static reference site.
 *
 * @remarks
 * File paths resolve relative to the config file. CLI flags override the corresponding
 * options and resolve their paths from the working directory.
 */
export interface SiteConfig {
  /** Site title. Defaults to `Configuration`. */
  title?: string;
  /** Deployment base path, such as `/docs/`. Defaults to `/`. */
  base?: string;
  /** Path to the ConfigDoc JSON export. Defaults to `configdoc.json`. */
  input?: string;
  /**
   * Directory for the generated site. A successful rebuild replaces its contents.
   * Defaults to `dist`.
   */
  outDir?: string;
  /**
   * Directory whose files are copied to the output root. Defaults to `public`.
   */
  publicDir?: string;
  /**
   * Maps slot names to module paths. Each module must default-export a React component.
   */
  slots?: Partial<Record<SlotName, string>>;
  /** Global CSS files loaded in order after the built-in styles. */
  styles?: string[];
  /** Astryx theme and initial color appearance. */
  theme?: {
    /** Built-in theme. Defaults to `neutral`. */
    preset?: "neutral" | "butter";
    /**
     * Path to a module that default-exports a defined Astryx theme. Takes precedence
     * over `preset`.
     */
    custom?: string;
    /**
     * Initial color appearance before applying a reader's saved preference. Defaults to
     * `system`.
     */
    appearance?: "system" | "light" | "dark";
  };
  /**
   * Page overrides keyed by Java binary name or canonical property path. For each
   * field, root overrides take precedence over path overrides, then binary-name
   * overrides.
   */
  schemas?: Record<string, Override>;
  /**
   * Root page overrides. The first entry matching the root's Java binary name (`type`)
   * or zero-based export position (`index`) wins. A root slug also starts its
   * navigation paths.
   */
  roots?: (Override & { type?: string; index?: number })[];
  /** Controls links from displayed Java classes and enums to Javadoc. */
  javadoc?: {
    /**
     * Javadoc locations keyed by `package` prefix. The longest match at a package
     * boundary wins. Use an absolute HTTP(S) `base` URL and supply `module` when it is
     * a directory under that URL.
     */
    sources?: { package: string; base: string; module?: string }[];
    /**
     * Receives a Java binary name, such as `com.example.Game$Mode`. Return an absolute
     * HTTP(S) URL, `null` to suppress the link, or `undefined` to use package mappings.
     */
    resolve?: (type: { name: string }) => string | null | undefined;
  };
}
/**
 * Provides contextual typing for the default export of a site configuration module.
 *
 * @param config - Site configuration to export.
 * @returns The supplied configuration object.
 */
export function defineConfig(config: SiteConfig) {
  return config;
}
