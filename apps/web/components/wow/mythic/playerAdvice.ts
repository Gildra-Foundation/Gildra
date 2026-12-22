import type { ReactNode } from "react";
import type { Cast } from "./dungeonPage.types";
import type { PullRoleSelection } from "./pullRoleStorage";

/** What the reader's specialization adds to the pull panel; comes from the lazy PlayerSpecTools. */
export type PlayerAdvice = {
  spec: string;
  role: Exclude<PullRoleSelection, "all">;
  /** The spec has a tool against this cast, whatever its own role. */
  helps: (cast: Cast) => boolean;
  /** The abilities to use on it. */
  render: (cast: Cast) => ReactNode;
  /** Forget the specialization (a role picked by hand wins). */
  clear: () => void;
};

/** Casts a role answers: its own first, then the whole party's, then those its spec can help with. */
export function castsForRole(casts: Cast[], role: PullRoleSelection, advice?: PlayerAdvice | null) {
  if (role === "all") return casts;
  return [
    ...casts.filter((cast) => cast.role === role),
    ...casts.filter((cast) => cast.role === "all"),
    ...(advice ? casts.filter((cast) => cast.role !== role && cast.role !== "all" && advice.helps(cast)) : []),
  ];
}
