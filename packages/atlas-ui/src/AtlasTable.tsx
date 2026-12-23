import type { HTMLAttributes, ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import clsx from "clsx";
import styles from "./AtlasTable.module.css";

export type AtlasColumn<T> = {
  key: string;
  header: ReactNode;
  /** Plain text of the header for the phone card layout when `header` is not a string. */
  label?: string;
  cell: (row: T, index: number) => ReactNode;
  /** The first column usually names the row: rendered as <th scope="row">. */
  rowHeader?: boolean;
  /** Numbers: tabular figures, aligned to the end. */
  numeric?: boolean;
  /** Makes the header a sort button: which way it is sorted now (`none` when by another column) and what a press does. */
  sort?: { direction: "ascending" | "descending" | "none"; onSort: () => void };
  className?: string;
};

/**
 * The one data table of the atlas (loot, item levels, version diffs): sticky
 * header, quiet row rules, tabular numbers, a focusable scroll region. On
 * phones `layout="cards"` turns each row into a small card of label: value
 * pairs instead of a sideways scroll (short tables); `layout="rows"` keeps a long list dense:
 * the name on its line, the other cells as one quiet line under it (numbers with their label, empty
 * cells left out; `--atlas-row-indent` is the width of the icon before the name); `scroll` keeps the grid.
 */
export function AtlasTable<T>({ columns, rows, rowKey, label, caption, layout = "scroll", bare = false, rowProps, maxWidth, className, testId }: {
  /** The columns: how each cell is drawn and what it is called. */
  columns: readonly AtlasColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T, index: number) => string;
  /** Accessible name of the scroll region. */
  label: string;
  caption?: ReactNode;
  /** What a phone does with it. */
  layout?: "scroll" | "cards" | "rows";
  /** No border and no fill: the table already stands on a panel. */
  bare?: boolean;
  /** Attributes of a row: `data-*` for its state, a class, a handler. */
  rowProps?: (row: T, index: number) => HTMLAttributes<HTMLTableRowElement> & { [key: `data-${string}`]: string | undefined };
  /** Cap the width of narrow tables (CSS length). */
  maxWidth?: string;
  className?: string;
  testId?: string;
}) {
  return (
    <div className={clsx(styles.region, layout === "cards" && styles.cards, layout === "rows" && styles.rows, bare && styles.bare, className)} role="group" aria-label={label} tabIndex={0} style={maxWidth ? { maxWidth } : undefined}>
      <table className={styles.table} data-testid={testId}>
        {caption ? <caption className={styles.caption}>{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" aria-sort={column.sort?.direction} className={clsx(column.numeric && styles.numeric, column.className)}>
                {column.sort ? (
                  <button type="button" className={styles.sort} onClick={column.sort.onSort}>
                    {column.header}
                    {column.sort.direction === "ascending" ? <ArrowUp aria-hidden="true" /> : column.sort.direction === "descending" ? <ArrowDown aria-hidden="true" /> : null}
                  </button>
                ) : column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)} {...rowProps?.(row, index)}>
              {columns.map((column) => {
                const Cell = column.rowHeader ? "th" : "td";
                const content = column.cell(row, index);
                const label = column.label ?? (typeof column.header === "string" ? column.header : undefined);
                return (
                  <Cell key={column.key} scope={column.rowHeader ? "row" : undefined} data-label={label} data-empty={content === "—" || content === null || content === undefined ? "" : undefined} className={clsx(column.numeric && styles.numeric, column.className)}>
                    {content}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
