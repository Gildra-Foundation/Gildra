"use client";

import { useMemo, useState, type ReactNode } from "react";
import clsx from "clsx";
import { ThemeScope } from "./valyro-ui/theme/ThemeScope";
import { ThemeContext } from "./valyro-ui/theme/ThemeProvider";
import { PortalContainerContext } from "./valyro-ui/primitives/Portal";
import "./valyro-ui/styles/tokens.css";
import "./valyro-public-theme.css";
import "./valyro-ui/styles/base.css";
import "./valyro-public-motion.css";
import bridge from "./valyroAtlasBridge.module.css";

/** The theme of the kit, once around the app with `root`: menus, tooltips and dialogs open inside it with the same colours. */
export function AtlasValyroScope({ children, locale, className, root }: {
  children: ReactNode;
  /** Language of dates and numbers in the controls: "en-GB", "ru-RU". */
  locale?: string;
  className?: string;
  /**
   * The scope of the whole page, under an `<html>` with `atlasRootAttributes`. Without it the scope declares the theme
   * again for its own part of the page: a layer in `<body>`, another theme.
   */
  root?: boolean;
}) {
  if (root) return <AtlasRootScope locale={locale} className={className}>{children}</AtlasRootScope>;
  return <ThemeScope theme="vercel" mode="dark" locale={locale} data-atlas-scope className={clsx(bridge.scope, bridge.root, className)}>{children}</ThemeScope>;
}

function AtlasRootScope({ children, locale, className }: { children: ReactNode; locale?: string; className?: string }) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const value = useMemo(() => ({ theme: "vercel" as const, mode: "dark" as const, locale }), [locale]);
  return (
    <div className={clsx("ui-theme-scope", bridge.root, className)} data-atlas-scope="true">
      <ThemeContext.Provider value={value}>
        <PortalContainerContext.Provider value={container}>{children}</PortalContainerContext.Provider>
      </ThemeContext.Provider>
      {/* Last child, so layers paint above the scope's content at equal z-index. */}
      <div ref={setContainer} className="ui-theme-scope__layers" />
    </div>
  );
}
