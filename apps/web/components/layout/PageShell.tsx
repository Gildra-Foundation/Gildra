import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { GAMES, type GameSlug } from "@/lib/games/registry";

/**
 * The page wrapper of block and catalog pages: `.app > .main`. Navigation and the legal footer come from the
 * global atlas bar (app/root-document.tsx) and AtlasFrame, so the shell renders no
 * header or footer of its own. `variant="route"` wraps children in the
 * `.section .route-section` column used by pages without a hero.
 */
export function PageShell({
  lang = "en",
  game = "wow",
  layout = "default",
  mainClassName,
  variant = "none",
  frame = false,
  children,
}: {
  lang?: Lang;
  game?: GameSlug;
  layout?: "default" | "bare";
  mainClassName?: string;
  /** "route" = children inside `.section.route-section`; "none" = children as-is (block pages). */
  variant?: "none" | "route";
  /** The children are an AtlasFrame: it owns <main> and puts the site footer after it, outside the landmark. */
  frame?: boolean;
  children: ReactNode;
}) {
  const body = variant === "route" ? <div className="section route-section">{children}</div> : children;
  if (layout === "bare") {
    return <>{children}</>;
  }
  return (
    <div className="app" data-game={game} lang={lang} style={GAMES[game].theme as React.CSSProperties | undefined}>
      {frame
        ? <div className={mainClassName ? `main ${mainClassName}` : "main"}>{body}</div>
        : <main className={mainClassName ? `main ${mainClassName}` : "main"}>{body}</main>}
    </div>
  );
}
