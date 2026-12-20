import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

export function Warning({ children }: { children: ReactNode }) {
  return (
    <HStack gap={2} vAlign="center">
      <Icon icon={TriangleAlert} label="Warning" />
      {children}
    </HStack>
  );
}
