import type { SchemaSlotProps } from "@fishingnetstudios/config-docgen-static/react";
import styles from "./Notice.module.css";
export default function Notice({ schema }: SchemaSlotProps) {
  return (
    <div className={styles.count}>{schema.properties.length} properties</div>
  );
}
