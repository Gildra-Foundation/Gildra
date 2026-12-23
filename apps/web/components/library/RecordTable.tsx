import type { ReactNode } from "react";
import Link from "next/link";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { qualityStyle, RecordIcon } from "@/components/database/CatalogRecordRow";
import styles from "./libraryResults.module.css";

export type RecordTableRow = {
  id: string; href: string; name: string; iconUrl?: string | null; quality?: number;
  /** One line under the name. */
  description?: string;
  /** Values by column key; a missing one is a dash. */
  facts: Record<string, ReactNode>;
  /** Analytics of the name link (read by CatalogBehavior). */
  track?: Record<string, string | number>;
  /** The button at the end of the row. */
  action?: ReactNode;
};

/**
 * Library records as a table: icon, name in its quality colour (the link covers the row), facts as columns.
 * The head sticks to the page, so there is no scroll region around it; phones read the facts in one line under the name.
 */
export function RecordTable({ nameLabel, columns, rows, iconSymbol, actionLabel }: {
  nameLabel: string;
  /** `numeric` columns stand to the right and keep their label on phones. */
  columns: { key: string; label: string; numeric?: boolean }[];
  rows: RecordTableRow[];
  iconSymbol?: string;
  /** Heading of the button column, for screen readers. */
  actionLabel?: string;
}) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col" className={styles.nameHead}>{nameLabel}</th>
          {columns.map((column) => <th key={column.key} scope="col" className={column.numeric ? styles.numeric : undefined}>{column.label}</th>)}
          {actionLabel ? <th scope="col" className={styles.actionHead}><AtlasHidden>{actionLabel}</AtlasHidden></th> : null}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const colour = qualityStyle(row.quality);
          return (
            <tr key={row.id} className={styles.row} style={colour} data-quality={colour ? row.quality : undefined} data-hover-preview={row.id} data-hover-icon={row.iconUrl || undefined}>
              <th scope="row" className={styles.nameCell}>
                <div className={styles.nameInner}>
                  <RecordIcon url={row.iconUrl} symbol={iconSymbol} size={32} />
                  <span className={styles.nameText}>
                    <Link href={row.href} prefetch={false} className={styles.link} data-track={row.track ? "catalog_detail_opened" : undefined} data-track-props={row.track ? JSON.stringify(row.track) : undefined}>{row.name}</Link>
                    {row.description ? <span className={styles.description}>{row.description}</span> : null}
                  </span>
                </div>
              </th>
              {columns.map(({ key, label, numeric }) => (
                <td key={key} className={numeric ? `${styles.fact} ${styles.numeric}` : styles.fact} data-label={numeric ? label : undefined} data-empty={row.facts[key] === undefined || undefined}>
                  {row.facts[key] ?? <span aria-hidden="true">—</span>}
                </td>
              ))}
              {row.action ? <td className={styles.actionCell}>{row.action}</td> : null}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
