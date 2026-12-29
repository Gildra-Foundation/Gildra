import type { GuideRole } from "./raidGuideTypes";

/** What the reader chose. It lives in the address (`#boss=…&difficulty=…&spec=…`), so a link opens the same view. */
export type GuideSelection = {
  boss: string;
  difficulty: "normal" | "heroic";
  /** 0: no specialization. */
  specId: number;
  role?: GuideRole;
  /** The trash pull a link points at. */
  pull?: string;
  /** The link leads to the raid map, not to a boss. */
  route?: boolean;
};
type GuideOptions = {
  bosses: readonly { id: string; heroicOnly?: boolean }[];
  specs: readonly { id: number; role: GuideRole }[];
};

/** Tab of the abilities: links to a mechanic open it. */
export const ABILITIES = "abilities";
const KEYS = ["boss", "difficulty", "spec", "role", "mechanic", "raid-pull", "phase"];
const ROLES: Record<string, GuideRole> = { tank: "tank", healer: "healer", melee: "melee", ranged: "ranged", dps: "melee" };
const paramsOf = (hash: string) => new URLSearchParams(hash.replace(/^#/, ""));

/** Other anchors of the page (#pulls, the skip link) must not reset the chosen boss. */
export function isGuideHash(hash: string, { bosses }: Pick<GuideOptions, "bosses">): boolean {
  const params = paramsOf(hash);
  return hash.length < 2 || KEYS.some((key) => params.has(key)) || bosses.some((boss) => boss.id === hash.slice(1));
}

export function readGuideSelection(hash: string, { bosses, specs }: GuideOptions): GuideSelection {
  const params = paramsOf(hash);
  const wanted = params.get("boss") ?? hash.replace(/^#/, "");
  const boss = bosses.find((item) => item.id === wanted) ?? bosses[0];
  const spec = specs.find((item) => item.id === Number(params.get("spec")));
  const role = spec?.role ?? ROLES[params.get("role") ?? ""];
  const pull = params.get("raid-pull");
  return {
    boss: boss.id,
    difficulty: boss.heroicOnly || params.get("difficulty") === "heroic" ? "heroic" : "normal",
    specId: spec?.id ?? 0,
    ...(role ? { role } : {}),
    ...(pull ? { pull } : {}),
    ...(pull || wanted === "trash" ? { route: true } : {}),
  };
}

export function guideHash({ boss, difficulty, specId, role, pull }: GuideSelection): string {
  const params = new URLSearchParams({ boss, difficulty });
  if (specId) params.set("spec", String(specId));
  else if (role) params.set("role", role);
  if (pull) params.set("raid-pull", pull);
  return `#${params}`;
}

// The map and the guide must agree on whether navigation stays in this tab.
export const plainGuideClick = (event: Pick<MouseEvent, "defaultPrevented" | "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">) => !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
