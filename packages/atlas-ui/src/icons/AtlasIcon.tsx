import type { ReactNode, SVGProps } from "react";

export type AtlasIconProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  /** CSS size in px (default 20). */
  size?: number;
  /** Accessible name; without it the icon is decoration and hidden from screen readers. */
  title?: string;
};
export type AtlasIconComponent = (props: AtlasIconProps) => ReactNode;

/**
 * The one drawing style of the site's icons: 24 × 24 grid, 2 px margin, 1.75 px round line in the text's colour,
 * `data-fill` parts are a quiet 18 % tint of the same colour. Sits next to lucide icons without a seam.
 * Real game icons (spells, items, classes) stay pictures; these are for actions, mechanics and places.
 */
export function createAtlasIcon(name: string, drawing: ReactNode): AtlasIconComponent {
  const Icon = ({ size = 20, title, ...rest }: AtlasIconProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={size} height={size}
      fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
      focusable="false" data-atlas-icon={name}
      {...(title ? { role: "img" } : { "aria-hidden": true })}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {drawing}
    </svg>
  );
  Icon.displayName = `AtlasIcon(${name})`;
  return Icon;
}

/** Props of a tinted part inside a drawing. */
export const tint = { fill: "currentColor", fillOpacity: 0.18 } as const;
