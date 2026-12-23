import type { ComponentProps, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import clsx from "clsx";
import styles from "./AtlasField.module.css";
import { Checkbox, type CheckboxProps } from "./valyro-ui/forms/Checkbox";
import { TextInput } from "./valyro-ui/forms/TextInput";

/** A form control with its label and one line under it: a hint, or the error instead of it. The controls are native, so a plain GET form works without a script. */
export function AtlasField({ label, hint, error, children, className, htmlFor }: {
  /** The name above the control. */
  label: ReactNode;
  /** What to enter, when the label does not say it. */
  hint?: ReactNode;
  /** What is wrong and how to fix it; read out at once. */
  error?: ReactNode;
  /** `AtlasInput`, `AtlasSelect` or another control. */
  children: ReactNode;
  className?: string;
  /** `id` of the control, so a press on the label reaches it. */
  htmlFor?: string;
}) {
  return (
    <div className={clsx(styles.field, error ? styles.invalid : null, className)}>
      <label className={styles.label} htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className={styles.error} role="alert">{error}</p> : hint ? <p className={styles.hint}>{hint}</p> : null}
    </div>
  );
}

/** One line of text, a number or a search. Takes every attribute of an `<input>`. */
export function AtlasInput({ icon, className, size, prefix, ...props }: ComponentProps<"input"> & {
  /** A sign at the start of the field: a magnifier. */
  icon?: ReactNode;
}) {
  // Preserve the uncommon native `size` / RDFa `prefix` contract rather than
  // interpreting it as Valyro's visual size / attached prefix text.
  if (size !== undefined || prefix !== undefined || props.type === "password") {
    return <span className={clsx(styles.inputWrap, icon ? styles.withIcon : null, className)}>
      {icon ? <span className={styles.icon} aria-hidden="true">{icon}</span> : null}
      <input className={styles.input} size={size} prefix={prefix} {...props} />
    </span>;
  }
  return <TextInput leftIcon={icon} className={className} {...props} />;
}

/** The native list of the system: short lists, plain forms, phones. Takes every attribute of a `<select>`; with pictures or groups take `AtlasValyroSelect`. */
export function AtlasSelect({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={clsx(styles.selectWrap, className)}>
      <select className={styles.select} {...props}>{children}</select>
    </span>
  );
}

/** A yes or no that is sent with a form, or one of several that can be on together. A setting that applies at once is `AtlasSwitch`. */
export function AtlasCheckbox({ className, ...props }: CheckboxProps & { label: ReactNode }) {
  return <Checkbox {...props} className={className} />;
}

/** A slider for a value where the feel matters more than the digit. Takes every attribute of a range `<input>`; print the value beside it. */
export function AtlasRange({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return <input type="range" className={clsx(styles.range, className)} {...props} />;
}
