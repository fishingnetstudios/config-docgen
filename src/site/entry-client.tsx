import { useEffect, type ComponentProps } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { Theme } from "@astryxdesign/core/theme";
import { LayerProvider } from "@astryxdesign/core/Layer";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import type { Manifest, SiteRenderer } from "./data.js";

function OfflineNotice() {
  const showToast = useToast();
  useEffect(
    () =>
      showToast({
        type: "error",
        uniqueID: "manifest",
        body: "Interactive navigation could not load. Page links still work.",
        endContent: (
          <Button
            label="Reload"
            variant="ghost"
            onClick={() => location.reload()}
          />
        ),
      }),
    [showToast],
  );
  return null;
}

export async function mount(
  app: SiteRenderer,
  theme: ComponentProps<typeof Theme>["theme"],
) {
  const { manifest, initial } = JSON.parse(
    document.getElementById("data")!.textContent!,
  );
  let site: Manifest;
  try {
    const response = await fetch(manifest);
    if (!response.ok) throw Error(response.statusText);
    site = await response.json();
  } catch {
    // Leave the pre-rendered reference and ordinary links available offline.
    const host = document.createElement("div");
    document.body.append(host);
    createRoot(host).render(
      <Theme theme={theme} mode="system">
        <LayerProvider>
          <OfflineNotice />
        </LayerProvider>
      </Theme>,
    );
    return;
  }
  hydrateRoot(document.getElementById("app")!, app({ site, initial }));
}
