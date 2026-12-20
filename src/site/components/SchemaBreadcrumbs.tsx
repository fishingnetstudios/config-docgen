import {
  Breadcrumbs,
  BreadcrumbItem,
  BreadcrumbMenuItem,
} from "@astryxdesign/core/Breadcrumbs";
import type { Manifest } from "../data.js";
import { trail } from "../navigation.js";

export function SchemaBreadcrumbs({
  site,
  via,
}: {
  site: Manifest;
  via: string;
}) {
  const steps = trail(site, via);
  const visible = steps.length > 4 ? steps.slice(-3) : steps;
  return (
    <Breadcrumbs variant="supporting">
      <BreadcrumbItem href={site.base}>Schema index</BreadcrumbItem>
      {steps.length > 4 && (
        <BreadcrumbItem
          menu={steps.slice(0, -3).map((step) => (
            <BreadcrumbMenuItem
              key={step.href}
              href={step.href}
              label={step.label}
            />
          ))}
        >
          Ancestors
        </BreadcrumbItem>
      )}
      {visible.map((step, i) =>
        i === visible.length - 1 ? (
          <BreadcrumbItem key={step.href} isCurrent>
            {step.label}
          </BreadcrumbItem>
        ) : (
          <BreadcrumbItem key={step.href} href={step.href}>
            {step.label}
          </BreadcrumbItem>
        ),
      )}
    </Breadcrumbs>
  );
}
