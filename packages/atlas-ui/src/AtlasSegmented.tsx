"use client";

import { SegmentedControl, type SegmentedControlProps } from "./valyro-ui/navigation/SegmentedControl";

/** One of two to four short choices, all in sight: a role, a mode, a filter. Longer lists are `AtlasSelect`; views of a page with their own content are `AtlasTabs`. */
export function AtlasSegmented({ className, ...props }: SegmentedControlProps) {
  return <SegmentedControl {...props} className={className} />;
}
