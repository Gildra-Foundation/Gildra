import type { PictureTile } from "@gildra/farsight/tiles";

/** What the stage (server-rendered) and the viewer that takes it over tell each other. */
export type StageCrumb = { label: string; href?: string; mapId?: number };
export type StagePoster = { aspect: number; tiles: PictureTile[] };
/** Maps one level down (and, on the map of the worlds, their continents). */
export type StagePlace = { id: number; name: string; href: string; places?: StagePlace[] };
export type StageHandle = {
  /** The shown line (short) and the head's description (the whole line). */
  setTitle(title: string, line: string, description?: string): void;
  setCrumbs(crumbs: StageCrumb[]): void;
  onCrumb(handler: ((mapId: number) => void) | null): void;
  ready(): void;
  setFull(full: boolean): void;
};
