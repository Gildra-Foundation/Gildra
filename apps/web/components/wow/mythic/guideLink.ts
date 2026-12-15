import type { MouseEvent } from "react";
import { navigateDungeon } from "../shared/dungeons/navigateDungeon";

// A client-side same-page navigation may change the URL without firing hashchange.
export function followGuideLink(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigateDungeon(event.currentTarget.hash);
}
