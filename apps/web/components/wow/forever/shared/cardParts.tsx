import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const tone = (value?: string) => (value ? { "--forever-tone": value } as CSSProperties : undefined);

/** One row: a sign (a lucide or site glyph) or a game icon, a name, one quiet line. */
export type RowProps = {
  href: string;
  /** Interface sign before the name. */
  sign?: ReactNode;
  /** Game icon (URL) instead of `sign`. */
  icon?: string;
  title: ReactNode;
  note?: ReactNode;
  /** Right edge: a number the player compares, or nothing (an arrow is drawn). */
  aside?: ReactNode;
};

type Look = {
  /** `row`, `sign`, `rowText`, `rowAside`, `crests`, `crest` of the CSS module. */
  classes: { readonly [name: string]: string };
  rowIcon: number; crestIcon: number; crestQuality?: number;
  /** The items come in one after another. */
  cascade?: boolean;
};

/** Rows and class crests in the look of the home page or of an inner one. The look is passed in so that a page loads its own styles only. */
export function foreverCards({ classes, rowIcon, crestIcon, crestQuality, cascade }: Look) {
  function Row({ href, sign, icon, title, note, aside }: RowProps) {
    return <Link className={classes.row} href={href} prefetch={false}>
      {icon ? <span className={classes.sign} data-icon="" aria-hidden="true"><Image src={icon} alt="" width={rowIcon} height={rowIcon} unoptimized loading="lazy" /></span>
        : sign ? <span className={classes.sign} aria-hidden="true">{sign}</span> : null}
      <span className={classes.rowText}><strong>{title}</strong>{note ? <span>{note}</span> : null}</span>
      <span className={classes.rowAside}>{aside ?? <ArrowRight aria-hidden="true" />}</span>
    </Link>;
  }

  /** A roster in one line (classes): `count` is how many stand in a row on a wide screen; a tablet shows two rows, a phone three in a row. */
  function Crests({ children, label, count = 9, className }: { children: ReactNode; label: string; count?: number; className?: string }) {
    return <nav aria-label={label} className={className}>
      <ul className={classes.crests} data-forever-cascade={cascade ? "" : undefined} style={{ "--forever-count": count, "--forever-half": Math.ceil(count / 2) } as CSSProperties}>{children}</ul>
    </nav>;
  }

  /** One crest: the game icon over the name; `color` is the class colour, `current` marks the open page of the roster. */
  function Crest({ href, icon, label, color, current = false }: { href: string; icon: string; label: string; color?: string; current?: boolean }) {
    return <li style={tone(color)}>
      <Link className={classes.crest} href={href} prefetch={false} aria-current={current ? "page" : undefined}>
        {/* An icon of the game's icon host is served as is; a local crest goes through the optimizer. */}
        <Image src={icon} alt="" width={crestIcon} height={crestIcon} quality={crestQuality} loading="lazy" decoding="async" unoptimized={/^https?:/.test(icon)} />
        <span>{label}</span>
      </Link>
    </li>;
  }

  return { Row, Crests, Crest };
}
