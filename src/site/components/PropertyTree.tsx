import { TreeList, type TreeListItemData } from "@astryxdesign/core/TreeList";
import { Icon } from "@astryxdesign/core/Icon";
import { Braces, CornerUpLeft, FileCode2, KeyRound } from "lucide-react";
import { useMemo } from "react";
import type { Manifest } from "../data.js";
import { href } from "../navigation.js";

export function PropertyTree({
  site,
  active,
}: {
  site: Manifest;
  active: string;
}) {
  const items = useMemo(() => {
    function branch(
      id: string,
      via: string,
      name: string,
      parents: string[],
    ): TreeListItemData {
      const route = site.routes[id];
      const repeat = parents.includes(id);
      const selected = active === via;
      const ancestor = active.startsWith(via + ".");
      const item: TreeListItemData = {
        id: via,
        label: name,
        href: href(site, id, via),
        isSelected: selected,
        isExpanded: selected || ancestor || (!active && !parents.length),
        startContent: (
          <Icon
            icon={repeat ? CornerUpLeft : parents.length ? Braces : FileCode2}
            color="secondary"
            label={repeat ? "Recursive reference" : undefined}
          />
        ),
      };
      // Keep deep subgraphs navigable by following their links without expanding every shared path.
      if (repeat || (parents.length >= 4 && !selected && !ancestor))
        return item;
      const children: TreeListItemData[] = [];
      const remaining = new Set(route.edges);
      for (const p of route.properties) {
        const key = encodeURIComponent(p.name).replaceAll(".", "%2E");
        const edges = route.edges.filter(
          (e) => e.label === key || e.label.startsWith(key + "["),
        );
        const branches = edges.map((edge) => {
          remaining.delete(edge);
          return branch(
            edge.target,
            via + "." + edge.label,
            edges.length === 1 ? p.name : site.routes[edge.target].title,
            [...parents, id],
          );
        });
        if (branches.length === 1) {
          children.push(branches[0]);
          continue;
        }
        children.push({
          id: via + "#" + p.anchor,
          label: p.name,
          description: p.typeLabel,
          href: href(site, id, via, p.anchor),
          startContent: <Icon icon={KeyRound} color="secondary" />,
          children: branches.length ? branches : undefined,
          isExpanded: branches.some((b) => b.isSelected || b.isExpanded),
        });
      }
      for (const e of remaining)
        children.push(
          branch(e.target, via + "." + e.label, decodeURIComponent(e.label), [
            ...parents,
            id,
          ]),
        );
      if (children.length) item.children = children;
      return item;
    }
    return site.roots.map((id) =>
      branch(id, site.routes[id].via, site.routes[id].title, []),
    );
  }, [site, active]);
  return (
    <TreeList
      aria-label="Configuration properties"
      density="compact"
      items={items}
    />
  );
}
