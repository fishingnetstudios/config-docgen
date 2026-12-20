import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { LayerProvider } from "@astryxdesign/core/Layer";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { SideNav, SideNavItem } from "@astryxdesign/core/SideNav";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { Theme } from "@astryxdesign/core/theme";
import {
  Braces,
  Sun,
  Moon,
  Monitor,
  FileCode2,
  Menu,
  X,
  ListTree,
  Files,
} from "lucide-react";
import { useState, useEffect, useRef, type ComponentProps } from "react";
import { ProgressProvider, useProgress } from "@bprogress/react";
import { ExternalLinkDialog } from "./components/ExternalLinkDialog.js";
import { InfoDialog } from "./components/InfoDialog.js";
import { PropertyTree } from "./components/PropertyTree.js";
import { SchemaReference } from "./components/SchemaReference.js";
import { SearchDialog } from "./components/SearchDialog.js";
import { Warning } from "./components/Warning.js";
import type { Manifest, Page, SiteData } from "./data.js";
import { contextPath } from "./navigation.js";
import { readJson } from "./readJson.js";
import { SiteContext, type LayoutSlotProps, type Slots } from "./slots.js";

type Props = SiteData & {
  theme: ComponentProps<typeof Theme>["theme"];
  slots: Slots;
};
function decodeFragment(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
export function Site(props: Props) {
  const [mode, setMode] = useState(props.site.appearance);
  return (
    <Theme theme={props.theme} mode={mode}>
      <LayerProvider>
        <ProgressProvider
          height="3px"
          color="var(--color-accent, #4169e1)"
          options={{ showSpinner: false }}
        >
          <Content {...props} mode={mode} setMode={setMode} />
        </ProgressProvider>
      </LayerProvider>
    </Theme>
  );
}

function Content({
  site,
  initial,
  slots,
  mode,
  setMode,
}: Props & {
  mode: Manifest["appearance"];
  setMode: (mode: Manifest["appearance"]) => void;
}) {
  const showToast = useToast();
  useEffect(() => {
    const preview = () => {
      const message = document.documentElement.dataset.previewError;
      if (message)
        showToast({
          type: "error",
          uniqueID: "preview",
          body: "Preview out of date — " + message,
        });
    };
    preview();
    window.addEventListener("configdoc:preview", preview);
    const note = document.documentElement.dataset.previewNote;
    if (note) {
      delete document.documentElement.dataset.previewNote;
      showToast({ type: "info", body: <Warning>{note}</Warning> });
    }
    return () => window.removeEventListener("configdoc:preview", preview);
  }, [showToast]);

  const [externalUrl, setExternalUrl] = useState<URL | null>(null);
  const [page, setPage] = useState(initial);
  const [via, setVia] = useState(initial ? site.routes[initial.id].via : "");
  const [index, setIndex] = useState(false);
  const [menu, setMenu] = useState(false);
  const { start, stop } = useProgress();
  const [loading, setLoading] = useState(false);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const id = decodeFragment(location.hash.slice(1));
    if (id && !document.getElementById(id))
      history.replaceState({}, "", location.pathname + location.search);
  }, [page]);

  const cache = useRef(new Map<string, Page>());
  async function loadSchema(id: string) {
    const data =
      cache.current.get(id) ?? (await readJson<Page>(site.routes[id].payload));
    cache.current.set(id, data);
    return data;
  }
  const route = page && site.routes[page.id];
  const ctx: LayoutSlotProps = {
    site,
    route,
    loadSchema,
    resolveBinding(p, path) {
      const binding = p.bindings?.find(
        (b) =>
          b.path.length === path.length &&
          path.every((x, i) => x === b.path[i]),
      );
      return binding && site.routes[binding.schema];
    },
  };
  useEffect(() => {
    const saved = localStorage.getItem("configdoc:" + site.base);
    if (saved === "dark" || saved === "light" || saved === "system")
      setMode(saved);
    if (initial) {
      cache.current.set(initial.id, initial);
      setVia(
        contextPath(
          site,
          initial.id,
          new URL(location.href).searchParams.get("via"),
        ),
      );
    }
    let request = 0;
    let loadingTimer: number | undefined;
    let progressStarted = false;
    function finishProgress() {
      window.clearTimeout(loadingTimer);
      if (progressStarted) {
        stop();
        progressStarted = false;
      }
    }
    async function navigate(url: URL, push: boolean) {
      const key = ++request;
      const id = Object.keys(site.routes).find(
        (k) => site.routes[k].url === url.pathname,
      );
      window.clearTimeout(loadingTimer);
      if (id && !cache.current.has(id)) {
        setLoading(true);
        if (!progressStarted) {
          loadingTimer = window.setTimeout(() => {
            progressStarted = true;
            start();
          }, 120);
        }
      }
      try {
        const next = id ? await loadSchema(id) : undefined;
        if (key !== request) return;
        if (push) history.pushState({}, "", url);
        setPage(next);
        setMenu(false);
        setVia(id ? contextPath(site, id, url.searchParams.get("via")) : "");
        document.title = id
          ? site.routes[id].title + " · " + site.title
          : site.title;
        requestAnimationFrame(() => {
          if (key !== request) return;
          main.current?.focus({ preventScroll: true });
          const anchor = document.getElementById(
            decodeFragment(url.hash.slice(1)),
          );
          if (anchor) anchor.scrollIntoView({ block: "start" });
          else main.current?.scrollTo(0, 0);
        });
      } catch {
        if (key !== request) return;
        if (!push) {
          location.reload();
          return;
        }
        const dismiss = showToast({
          type: "error",
          uniqueID: "navigation",
          body: "Could not load the schema.",
          endContent: (
            <Button
              label="Retry"
              variant="ghost"
              onClick={() => {
                dismiss();
                void navigate(url, true);
              }}
            />
          ),
        });
      } finally {
        if (key === request) {
          finishProgress();
          setLoading(false);
        }
      }
    }
    function follow(e: MouseEvent) {
      const a = (e.target as Element).closest("a");
      if (
        !a ||
        !a.href ||
        a.hasAttribute("download") ||
        e.button ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.shiftKey ||
        e.defaultPrevented
      )
        return;
      const url = new URL(a.href);
      if (
        (url.protocol === "https:" || url.protocol === "http:") &&
        (url.origin !== location.origin || a.hasAttribute("data-javadoc")) &&
        a.closest(".cd") &&
        (!a.target || a.target === "_blank" || a.target === "_self")
      ) {
        e.preventDefault();
        setExternalUrl(url);
        return;
      }
      if (
        a.target ||
        url.origin !== location.origin ||
        (url.pathname !== site.base &&
          !Object.values(site.routes).some((r) => r.url === url.pathname))
      )
        return;
      e.preventDefault();
      void navigate(url, true);
    }
    function back() {
      setExternalUrl(null);
      void navigate(new URL(location.href), false);
    }
    document.addEventListener("click", follow);
    window.addEventListener("popstate", back);
    return () => {
      request++;
      finishProgress();
      document.removeEventListener("click", follow);
      window.removeEventListener("popstate", back);
    };
  }, []);
  return (
    <SiteContext.Provider value={ctx}>
      <ExternalLinkDialog url={externalUrl} onClose={() => setExternalUrl(null)} />
      <div className="cd">
        <header>
          {slots.HeaderStart && <slots.HeaderStart {...ctx} />}
          <div className="mobile">
            <IconButton
              label={menu ? "Close menu" : "Menu"}
              tooltip={menu ? "Close menu" : "Open menu"}
              variant="ghost"
              icon={<Icon icon={menu ? X : Menu} />}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            />
          </div>
          <Link className="brand" href={site.base}>
            <HStack as="span" gap={1} vAlign="center">
              <Icon icon={Braces} color="accent" />
              <Text weight="semibold" maxLines={1}>
                {site.title}
              </Text>
            </HStack>
          </Link>
          <SearchDialog site={site} />
          <div className="appearance">
            <Selector
              label="Appearance"
              isLabelHidden
              variant="secondary"
              presentation="adaptive"
              value={mode}
              options={[
                {
                  label: "System",
                  value: "system",
                  icon: <Icon icon={Monitor} />,
                },
                { label: "Light", value: "light", icon: <Icon icon={Sun} /> },
                { label: "Dark", value: "dark", icon: <Icon icon={Moon} /> },
              ]}
              onChange={(value) => {
                if (
                  value === "light" ||
                  value === "dark" ||
                  value === "system"
                ) {
                  setMode(value);
                  localStorage.setItem("configdoc:" + site.base, value);
                }
              }}
            />
          </div>
          <InfoDialog />
          {slots.HeaderEnd && <slots.HeaderEnd {...ctx} />}
        </header>
        <div className="frame">
          <aside
            aria-label="Schema navigation"
            className={menu ? "opened" : ""}
          >
            {slots.SidebarStart && <slots.SidebarStart {...ctx} />}
            <TabList
              role="tablist"
              aria-label="Navigation view"
              value={index ? "schemas" : "properties"}
              onChange={(value) => setIndex(value === "schemas")}
              hasDivider
              size="sm"
            >
              <Tab
                label="Properties"
                icon={<Icon icon={ListTree} />}
                value="properties"
                panelId="cd-properties"
              />
              <Tab
                icon={<Icon icon={Files} />}
                label="Schemas"
                value="schemas"
                panelId="cd-schemas"
              />
            </TabList>
            <div
              role="tabpanel"
              id="cd-schemas"
              aria-label="Schemas"
              hidden={!index}
            >
              {index && (
                <SideNav>
                  {Object.entries(site.routes).map(([id, r]) => (
                    <SideNavItem
                      key={id}
                      href={r.url}
                      label={r.title}
                      isSelected={page?.id === id}
                    />
                  ))}
                </SideNav>
              )}
            </div>
            <div
              role="tabpanel"
              id="cd-properties"
              aria-label="Properties"
              hidden={index}
            >
              {!index && <PropertyTree site={site} active={via} />}
            </div>
            {slots.SidebarEnd && <slots.SidebarEnd {...ctx} />}
          </aside>
          <main ref={main} tabIndex={-1} aria-busy={loading || undefined}>
            {page ? (
              <SchemaReference ctx={ctx} page={page} via={via} slots={slots} />
            ) : (
              <>
                {slots.HomeBefore && <slots.HomeBefore {...ctx} />}
                <Heading level={1}>Schema index</Heading>
                <List>
                  {Object.entries(site.routes).map(([id, r]) => (
                    <ListItem
                      key={id}
                      href={r.url}
                      startContent={<Icon icon={FileCode2} color="secondary" />}
                      label={<Text weight="medium">{r.title}</Text>}
                      description={
                        r.properties.length +
                        (r.properties.length === 1
                          ? " property"
                          : " properties")
                      }
                      endContent={
                        site.roots.includes(id) ? (
                          <Badge label="Root" />
                        ) : undefined
                      }
                    />
                  ))}
                </List>
                {slots.HomeAfter && <slots.HomeAfter {...ctx} />}
              </>
            )}
            {slots.Footer && (
              <footer>
                <slots.Footer {...ctx} />
              </footer>
            )}
          </main>
        </div>
      </div>
    </SiteContext.Provider>
  );
}
