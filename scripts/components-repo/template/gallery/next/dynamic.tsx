import { lazy, Suspense, type ComponentType } from "react";

/** Stand-in for next/dynamic in the gallery. */
export default function dynamic<P extends object>(load: () => Promise<ComponentType<P> | { default: ComponentType<P> }>) {
  const Part = lazy(async () => { const part = await load(); return "default" in part ? part : { default: part }; }) as unknown as ComponentType<P>;
  return function Dynamic(props: P) { return <Suspense fallback={null}><Part {...props} /></Suspense>; };
}
