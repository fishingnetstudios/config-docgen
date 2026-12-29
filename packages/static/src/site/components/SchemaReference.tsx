import { Badge } from "@astryxdesign/core/Badge";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import {
  MetadataList,
  MetadataListItem,
} from "@astryxdesign/core/MetadataList";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ExternalLink } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import type {
  BindingPath,
  Property,
} from "@fishingnetstudios/config-docgen-core";
import type { Page } from "../data.js";
import type { LayoutSlotProps, Slots } from "../slots.js";
import { href } from "../navigation.js";
import { SchemaBreadcrumbs } from "./SchemaBreadcrumbs.js";

export function SchemaReference({
  ctx,
  page,
  slots,
  via,
}: {
  ctx: LayoutSlotProps;
  page: Page;
  slots: Slots;
  via: string;
}) {
  const { site, route } = ctx;
  const { schema, types } = page;
  const props = { ...ctx, page, schema };
  function renderType(
    property: Property,
    id: string,
    path: BindingPath = [],
    seen: string[] = [],
  ): ReactNode {
    const t = types[id];
    if (seen.includes(id)) return "…";
    const child = (ref: string, step?: number | "component") =>
      renderType(property, ref, step === undefined ? path : [...path, step], [
        ...seen,
        id,
      ]);
    if (t.kind === "array") return <>{child(t.component, "component")}[]</>;
    if (t.kind === "parameterized")
      return (
        <>
          {child(t.raw)}&lt;
          {t.arguments.map((arg, i) => (
            <Fragment key={i}>
              {i ? ", " : ""}
              {child(arg, i)}
            </Fragment>
          ))}
          &gt;
        </>
      );
    if (t.kind === "wildcard")
      return (
        <>
          ?
          {t.lowerBounds.length
            ? " super "
            : t.upperBounds.length
              ? " extends "
              : ""}
          {(t.lowerBounds.length ? t.lowerBounds : t.upperBounds).map((ref) => (
            <Fragment key={ref}>{child(ref)}</Fragment>
          ))}
        </>
      );
    const target = ctx.resolveBinding(property, path);
    const suffix =
      (property.bindings?.length ?? 0) > 1 ? "[" + path.join(",") + "]" : "";
    const edge = route?.edges.find(
      (e) =>
        site.routes[e.target] === target &&
        decodeURIComponent(e.label) === property.name + suffix,
    );
    const unresolved = t.kind === "class" && t.unresolved;
    const schemaUrl = edge
      ? href(site, edge.target, via + "." + edge.label)
      : target?.url;
    const javadoc = unresolved ? undefined : page.links[id];
    const url = unresolved ? undefined : (schemaUrl ?? javadoc);
    const name = t.name.split(/[.$]/).pop();
    return (
      <span
        className="type-reference"
        data-unresolved={unresolved || undefined}
        title={t.name}
      >
        <Text type="inherit" color="inherit">
          {url ? (
            <Link
              type="inherit"
              hasUnderline
              data-javadoc={schemaUrl ? undefined : true}
              href={url}
              target={schemaUrl ? undefined : "_blank"}
              rel={schemaUrl ? undefined : "noopener noreferrer"}
            >
              {name}
            </Link>
          ) : (
            name
          )}
        </Text>
        {schemaUrl && javadoc && (
          <IconButton
            label={t.name + " Javadoc"}
            tooltip={"Preview " + t.name + " Javadoc"}
            icon={<Icon icon={ExternalLink} size="sm" />}
            variant="ghost"
            size="sm"
            data-javadoc
            href={javadoc}
            target="_blank"
            rel="noopener noreferrer"
          />
        )}
      </span>
    );
  }
  return (
    <>
      <SchemaBreadcrumbs site={site} via={via} />
      <Heading level={1}>{route?.title}</Heading>
      {schema.kind === "class" && (
        <code>{(types[schema.type] as { name: string }).name}</code>
      )}
      {slots.SchemaBefore && <slots.SchemaBefore {...props} />}
      {schema.properties.map((property, i) => {
        const anchor = route!.properties[i].anchor;
        const type = types[property.type];
        const shapes =
          schema.kind === "class"
            ? schema.shapes?.filter((shape) => shape.property === property.name)
            : undefined;
        const flags = [
          "optional",
          "constant",
          "transient",
          "fallback",
          "discriminator",
        ].filter(
          (k) =>
            Object.hasOwn(property, k) && Reflect.get(property, k) === true,
        );
        return (
          <article key={anchor} id={property.name}>
            {slots.PropertyBefore && (
              <slots.PropertyBefore {...props} property={property} />
            )}
            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <Heading level={2}>
                <Link href={"#" + anchor}>{property.name}</Link>
              </Heading>
              <code className="property-type">
                {renderType(property, property.type)}
              </code>
            </HStack>
            {flags.map((flag) => (
              <Badge label={flag} key={flag} />
            ))}
            {!!property.aliases.length && (
              <Text type="supporting" color="secondary" display="block">
                Aliases · {property.aliases.join(", ")}
              </Text>
            )}
            {property.description.length > 0 && (
              <Text as="p" display="block">
                {property.description.join("\n")}
              </Text>
            )}
            {type.kind === "enum" && type.constants.length > 0 && (
              <MetadataList title="Values" className="property-values">
                {type.constants.map(({ name, value }) => (
                  <MetadataListItem key={name} label={name}>
                    {value === undefined ? name : String(value)}
                  </MetadataListItem>
                ))}
              </MetadataList>
            )}
            {property.validations.map((v, j) => (
              <div
                className="check"
                key={j}
                title={
                  (types[page.validations[v].type] as { name?: string }).name
                }
              >
                {page.validations[v].message}
              </div>
            ))}
            {"fieldName" in property && (
              <Text type="supporting" color="secondary" display="block">
                {[
                  property.normalizer &&
                    "Normalizer · " + property.normalizer.strategy,
                  property.denormalizer &&
                    "Denormalizer · " + property.denormalizer.strategy,
                ]
                  .filter(Boolean)
                  .join(" / ")}
              </Text>
            )}
            {!!shapes?.length && (
              <MetadataList className="property-values">
                {shapes.map((shape) => {
                  const label = encodeURIComponent(
                    shape.property + "=" + shape.value,
                  ).replaceAll(".", "%2E");
                  return (
                    <MetadataListItem key={label} label={String(shape.value)}>
                      <Link href={href(site, shape.schema, via + "." + label)}>
                        {site.routes[shape.schema].title}
                      </Link>
                    </MetadataListItem>
                  );
                })}
              </MetadataList>
            )}
            {slots.PropertyAfter && (
              <slots.PropertyAfter {...props} property={property} />
            )}
          </article>
        );
      })}
      {slots.SchemaAfter && <slots.SchemaAfter {...props} />}
    </>
  );
}
