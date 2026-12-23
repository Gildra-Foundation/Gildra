"use client";

import { Switch, type SwitchProps } from "./valyro-ui/forms/Switch";

/** A setting that applies at once: compare with last week, show names. A yes or no sent with a form is `AtlasCheckbox`. */
export function AtlasSwitch({ className, ...props }: SwitchProps) {
  return <Switch {...props} className={className} />;
}
