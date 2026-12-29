import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Layout, LayoutContent, VStack } from "@astryxdesign/core/Layout";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { HStack } from "@astryxdesign/core/HStack";
import { useToast } from "@astryxdesign/core/Toast";
import { Spinner } from "@astryxdesign/core/Spinner";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@astryxdesign/core/Link";
import { Search as SearchIcon, RotateCcw } from "lucide-react";
import { useState, useEffect, useRef, type ReactNode } from "react";
import type { Manifest, SearchRow } from "../data.js";
import { paths, href, trail } from "../navigation.js";
import { readJson } from "../readJson.js";
import { Warning } from "./Warning.js";

export function SearchDialog({ site }: { site: Manifest }) {
  const label = (path: string) =>
    trail(site, path).map((step) => step.label).join(" › ");
  const [isOpen, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [rows, setRows] = useState<SearchRow[]>();
  const [failed, setFailed] = useState(false);
  const showToast = useToast();
  const pending = useRef(false);
  const dismissWarning = useRef<(() => void) | undefined>(undefined);
  async function load() {
    if (pending.current) return;
    pending.current = true;
    dismissWarning.current?.();
    setFailed(false);
    try {
      setRows(await readJson<SearchRow[]>(site.search));
    } catch {
      setFailed(true);
      dismissWarning.current = showToast({
        type: "info",
        uniqueID: "search-index",
        body: (
          <Warning>
            Full-text search is unavailable. Searching names and paths only.
          </Warning>
        ),
      });
    } finally {
      pending.current = false;
    }
  }
  function open() {
    setOpen(true);
    if (!rows) load();
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        open();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  });
  const q = text.toLowerCase().trim();
  const matches: { score: number; node: ReactNode }[] = [];
  if (q) {
    const extras = new Set(
      rows
        ?.filter((r) => r.text.includes(q))
        .map((r) => JSON.stringify([r.id, r.index])),
    );
    for (const [id, route] of Object.entries(site.routes)) {
      if (route.title.toLowerCase().includes(q))
        matches.push({
          score: 0,
          node: (
            <Link key={id} href={route.url}>
              {route.title}
            </Link>
          ),
        });
      let contexts: string[] | undefined;
      route.properties.forEach((p, i) => {
        const name = p.name.toLowerCase();
        const key = JSON.stringify([id, i]);
        if (!name.includes(q) && !extras.has(key) && !q.includes(".")) return;
        contexts ??= paths(site, id);
        const hits = contexts.filter((v) =>
          (decodeURIComponent(v) + "." + p.name).toLowerCase().includes(q),
        );
        if (!hits.length && !extras.has(key) && !name.includes(q)) return;
        const primary = hits[0] ?? route.via;
        const others = contexts.filter((v) => v !== primary);
        matches.push({
          score:
            name === q || (q.includes(".") && hits.length)
              ? 0
              : name.includes(q)
                ? 1
                : 2,
          node: (
            <section key={key}>
              <Link href={href(site, id, primary, p.anchor)}>
                <strong>{p.name}</strong>
                <Text type="supporting" color="secondary" display="block">
                  {label(primary)}
                </Text>
              </Link>
              {!!others.length && (
                <details>
                  <summary>Other paths ({others.length})</summary>
                  {others.map((v) => (
                    <Link key={v} href={href(site, id, v, p.anchor)}>
                      {label(v)}
                    </Link>
                  ))}
                </details>
              )}
            </section>
          ),
        });
      });
    }
  }
  return (
    <>
      <div className="mobile">
        <IconButton
          icon={<Icon icon={SearchIcon} />}
          label="Search"
          tooltip="Search documentation"
          variant="ghost"
          onClick={open}
        />
      </div>
      <div className="desktop-search">
        <Button
          label="Search"
          icon={<Icon icon={SearchIcon} />}
          variant="secondary"
          endContent={<kbd>Ctrl K</kbd>}
          onClick={open}
        />
      </div>
      <Dialog isOpen={isOpen} onOpenChange={setOpen} width={580} padding={4}>
        <Layout
          height="auto"
          header={<DialogHeader title="Search documentation" />}
          content={
            <LayoutContent isScrollable={false}>
              <VStack gap={3}>
                <TextInput
                  type="search"
                  label="Search"
                  isLabelHidden
                  hasAutoFocus
                  hasClear
                  placeholder="Search names, paths and descriptions"
                  value={text}
                  onChange={setText}
                />
                {(q || failed) && (
                  <div
                    className="cd-results"
                    onClick={(e) => {
                      if ((e.target as Element).closest("a")) setOpen(false);
                    }}
                  >
                    {failed && (
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <Text type="supporting">Names and paths only</Text>
                        <Button
                          label="Retry"
                          icon={<Icon icon={RotateCcw} />}
                          size="sm"
                          variant="secondary"
                          onClick={load}
                        />
                      </HStack>
                    )}
                    {q && !matches.length && (
                      <div role="status">
                        {rows || failed ? (
                          <EmptyState title="No matches" isCompact />
                        ) : (
                          <Spinner label="Searching descriptions" />
                        )}
                      </div>
                    )}
                    {matches
                      .sort((a, b) => a.score - b.score)
                      .map((m) => m.node)}
                  </div>
                )}
              </VStack>
            </LayoutContent>
          }
        />
      </Dialog>
    </>
  );
}
