import type { MouseEvent } from "react";

// The application router can replace a fragment without firing hashchange.
export function accountLink(event: MouseEvent<HTMLElement>) {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest("a");
  if (!link || link.pathname !== location.pathname || link.search !== location.search || !link.hash) return;
  event.preventDefault();
  if (link.hash !== location.hash) history.pushState(history.state,"",link.href);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  link.closest<HTMLElement>("[popover]")?.hidePopover();
}
