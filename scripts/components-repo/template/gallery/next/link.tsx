import type { AnchorHTMLAttributes, Ref } from "react";

/** Stand-in for next/link in the gallery: a plain link. */
export default function Link({ prefetch, replace, scroll, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: unknown; replace?: boolean; scroll?: boolean; ref?: Ref<HTMLAnchorElement> }) {
  void prefetch; void replace; void scroll;
  return <a {...rest} />;
}
