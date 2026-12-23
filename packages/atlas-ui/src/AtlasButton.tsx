import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Button } from "./valyro-ui/basic/Button";
import styles from "./AtlasButton.module.css";

type Variant = "primary" | "secondary" | "ghost";
type Common = {
  children: ReactNode;
  /** `primary` once in a block, for its main action; `ghost` for the quiet one beside it. */
  variant?: Variant;
  icon?: ReactNode;
  /** A sign after the text: an arrow. */
  iconAfter?: ReactNode;
  className?: string;
  /** `sm` for a toolbar; on a phone both are 44 px tall. */
  size?: "md" | "sm";
};

// A jump within the page ("#section") is a plain anchor: as a Next Link it made the router prefetch the whole
// current page again (161 KB on the M+ hub).
/** A link that looks like a button: an action that opens another page. */
export function AtlasLinkButton({ href, external, children, variant = "secondary", icon, iconAfter, className, size = "md", prefetch }: Common & {
  /** An address of the site, `#section` or a full address with `external`. */
  href: string;
  /** Another site: opens in a new tab. */
  external?: boolean;
  /** `false` keeps Next from loading the page ahead. */
  prefetch?: boolean;
}) {
  return <Button asChild variant={variant} size={size} leftIcon={icon} rightIcon={iconAfter} className={clsx(styles.button, className)}>
    {external
      ? <a href={href} target="_blank" rel="noreferrer">{children}</a>
      : href.startsWith("#") ? <a href={href}>{children}</a>
      : <Link href={href} prefetch={prefetch}>{children}</Link>}
  </Button>;
}

/** An action on the page. Takes every attribute of a `<button>`; `type` is `button` unless the form needs `submit`. */
export function AtlasButton({ children, variant = "secondary", icon, iconAfter, className, size = "md", type = "button", ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <Button type={type} variant={variant} size={size} leftIcon={icon} rightIcon={iconAfter} className={clsx(styles.button, className)} {...rest}>{children}</Button>;
}
