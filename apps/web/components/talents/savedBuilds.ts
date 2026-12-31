import { readStored, readStoredJson, writeStored, writeStoredJson } from "@/lib/client/stored";

/** Builds a player saved in this browser, per specialization: the newest first, and the one opened last. */
export type SavedBuild = { id: string; name: string; loadout: string; savedAt: string; buildVersion: string };

const LIBRARY_LIMIT = 24;
export const BUILD_NAME_LIMIT = 48;
/** The one build an earlier version of the page kept, for Fury warriors only. */
const LEGACY_KEY = "gildra:talents:saved-build:v1";
export const libraryKey = (specSlug: string) => `gildra:talents:build-library:v2:${specSlug}`;
export const activeBuildKey = (specSlug: string) => `gildra:talents:active-build:v2:${specSlug}`;

const isBuild = (value: unknown): value is SavedBuild => {
  const build = value as Partial<SavedBuild> | null;
  return Boolean(build) && [build!.id, build!.name, build!.loadout, build!.savedAt, build!.buildVersion].every((field) => typeof field === "string");
};

export function parseBuildLibrary(raw: string | null): SavedBuild[] {
  try {
    const saved: unknown = JSON.parse(raw ?? "null");
    return Array.isArray(saved) ? saved.filter(isBuild).slice(0, LIBRARY_LIMIT) : [];
  } catch { return []; }
}

const createBuildId = (specSlug: string) =>
  "randomUUID" in crypto ? crypto.randomUUID() : `${specSlug}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** False when the browser refused to keep the library. */
export function writeBuildLibrary(specSlug: string, builds: SavedBuild[], activeId: string | null) {
  const kept = writeStoredJson(libraryKey(specSlug), builds);
  return writeStored(activeBuildKey(specSlug), activeId) && kept;
}

/** The saved builds of a specialization; the first visit after the update moves the legacy build into the library. */
export function openBuildLibrary(specSlug: string, defaultName: string): SavedBuild[] {
  const raw = readStored(libraryKey(specSlug));
  if (raw !== null || specSlug !== "fury-warrior") return parseBuildLibrary(raw);
  const legacy = readStoredJson(LEGACY_KEY) as Partial<Record<keyof SavedBuild, unknown>> | null;
  if (typeof legacy?.loadout !== "string") return [];
  const text = (value: unknown, otherwise: string) => typeof value === "string" ? value : otherwise;
  const moved: SavedBuild = {
    id: createBuildId(specSlug),
    name: text(legacy.name, "").trim().slice(0, BUILD_NAME_LIMIT) || defaultName,
    loadout: legacy.loadout,
    savedAt: text(legacy.savedAt, new Date().toISOString()),
    buildVersion: text(legacy.buildVersion, "legacy"),
  };
  writeBuildLibrary(specSlug, [moved], moved.id);
  return [moved];
}

/** The library with the build on top: in place of the saved build `id`, or as a new one. */
export function withBuild(builds: SavedBuild[], specSlug: string, id: string | null, build: Omit<SavedBuild, "id" | "savedAt">) {
  const known = id && builds.some((item) => item.id === id) ? id : createBuildId(specSlug);
  const saved: SavedBuild = { ...build, id: known, name: build.name.slice(0, BUILD_NAME_LIMIT), savedAt: new Date().toISOString() };
  return { saved, builds: [saved, ...builds.filter((item) => item.id !== known)].slice(0, LIBRARY_LIMIT) };
}

/** Keep the copy label visible even when the original has reached the name limit. */
export function copyBuildName(builds: SavedBuild[], name: string, suffix: string) {
  const names = new Set(builds.map((build) => build.name));
  for (let n = 1; ; n++) {
    const tag = n === 1 ? suffix : `${suffix} ${n}`;
    const base = name.slice(0, BUILD_NAME_LIMIT - tag.length).replace(/[\uD800-\uDBFF]$/, "").trimEnd();
    const candidate = base + tag;
    if (!names.has(candidate)) return candidate;
  }
}
