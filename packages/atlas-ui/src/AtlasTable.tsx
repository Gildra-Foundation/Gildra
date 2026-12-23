import type { HTMLAttributes, ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import clsx from "clsx";
import styles from "./AtlasTable.module.css";

export type AtlasColumn<T> = {
  key: string;
  header: ReactNode;
  /** The header in words, for a phone, when `header` is not plain text. */
  label?: string;
  /** What stands in the cell; "—" for an empty one. */
  cell: (row: T, index: number) => ReactNode;
  /** This column names the row: usually the first one. */
  rowHeader?: boolean;
  /** Numbers stand to the right, digits of one width. */
  numeric?: boolean;
  /** Makes the header a sort button: which way it is sorted now (`none` when by another column) and what a press does. */
  sort?: { direction: "ascending" | "descending" | "none"; onSort: () => void };
  className?: string;
};

/** Values to compare across rows: loot, prices, ratings. The header stays in sight, numbers stand to the right. Sorting is yours: `sort` of a column draws the button. */
export function AtlasTable<T>({ columns, rows, rowKey, label, caption, layout = "scroll", bare = false, rowProps, maxWidth, className, testId }: {
  /** The columns: how each cell is drawn and what it is called. */
  columns: readonly AtlasColumn<T>[];
  /** The data, in the order it is shown. */
  rows: readonly T[];
  /** A name of the row that never repeats. */
  rowKey: (row: T, index: number) => string;
  label: string;
  /** A visible line above the table. */
  caption?: ReactNode;
  /**
   * What a phone does with it. `scroll` keeps the grid; `cards` turns a short table into blocks of label and value;
   * `rows` keeps a long list dense: the name, and the other cells in one quiet line under it.
   */
  layout?: "scroll" | "cards" | "rows";
  /** No border and no fill: the table already stands on a panel. */
  bare?: boolean;
  /** Attributes of a row: `data-*` for its state, a class, a handler. */
  rowProps?: (row: T, index: number) => HTMLAttributes<HTMLTableRowElement> & { [key: `data-${string}`]: string | undefined };
  /** The widest a table of two or three columns may get, a CSS length. */
  maxWidth?: string;
  className?: string;
  /** `data-testid` of the table. */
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
