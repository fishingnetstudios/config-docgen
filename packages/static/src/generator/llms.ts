import type { Manifest } from "../site/data.js";

function markdownText(value: string) {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\`*_[\]<>#&]/g, "\\$&");
}

export function renderLlmsTxt(site: Manifest) {
  const links = Object.values(site.routes).map((route) => {
    const title = markdownText(route.title) || "Schema";
    return `- [${title}](./${route.url.slice(site.base.length)})`;
  });
  return [
    "# " + (markdownText(site.title) || "Configuration reference"),
    "",
    "> Generated configuration reference for the schemas in this ConfigDoc export.",
    "",
    "## Reference",
    "",
    "- [Schema index](./)",
    ...links,
    "",
  ].join("\n");
}
