"use client";

import type { ComponentProps } from "react";
import { AtlasPagination } from "@gildra/atlas-ui/AtlasPagination";

/**
 * Paging of a library list, rendered on the client side of the boundary so the paging links reach
 * the Valyro `asChild` slot as plain elements (a server-passed child can arrive as a lazy reference,
 * and the slot would then wrap the link in a <button>).
 */
export function LibraryPager(props: ComponentProps<typeof AtlasPagination>) {
  return <AtlasPagination {...props} />;
}
