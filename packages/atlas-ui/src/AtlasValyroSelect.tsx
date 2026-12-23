"use client";

import { Select, type SelectProps } from "./valyro-ui/forms/Select";

/** A list to choose from with pictures, notes or groups. Short plain lists and forms are `AtlasSelect`: the system opens it better on a phone. */
export function AtlasValyroSelect({ className, ...props }: SelectProps) {
  return <Select {...props} className={className} />;
}
