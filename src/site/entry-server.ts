import { renderToString } from "react-dom/server";
import type { SiteRenderer, SiteData } from "./data.js";

export function createRenderer(app: SiteRenderer) {
  return (data: SiteData) => renderToString(app(data));
}
