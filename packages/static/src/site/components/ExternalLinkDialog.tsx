import { Dialog } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, HStack } from "@astryxdesign/core/Layout";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ExternalLink, X } from "lucide-react";

/** Preview the original link. Cross-origin frame navigation is opaque to the host. */
export function ExternalLinkDialog({
  url,
  onClose,
}: {
  url: URL | null;
  onClose: () => void;
}) {
  function changeOpen(open: boolean) {
    if (!open) onClose();
  }
  return (
    <Dialog
      isOpen={!!url}
      onOpenChange={changeOpen}
      variant="fullscreen"
      aria-label="External link preview"
      padding={0}
    >
      {url && (
        <Layout
          header={
            <HStack gap={2} vAlign="center" style={{ padding: "8px 12px" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <TextInput
                  type="url"
                  label="Original URL"
                  isLabelHidden
                  isReadOnly
                  width="100%"
                  value={url.href}
                />
              </div>
              <IconButton
                label="Open in new tab"
                tooltip="Open in new tab"
                icon={<Icon icon={ExternalLink} />}
                size="lg"
                variant="secondary"
                href={url.href}
                target="_blank"
                rel="noopener noreferrer"
              />
              <IconButton
                label="Close"
                tooltip="Close"
                size="lg"
                variant="secondary"
                icon={<Icon icon={X} size="lg" />}
                onClick={onClose}
              />
            </HStack>
          }
          content={
            <LayoutContent isScrollable={false} padding={0}>
              <iframe
                title={"Preview of " + url.host}
                src={url.href}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                style={{
                  display: "block",
                  width: "100%",
                  height: "100%",
                  border: 0,
                }}
              />
            </LayoutContent>
          }
        />
      )}
    </Dialog>
  );
}
